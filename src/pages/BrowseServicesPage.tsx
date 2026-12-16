import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { SERVICE_CATEGORIES, type SalonService } from '../shared/types';
import { apiRequest } from '../lib/api';
import { ServiceCard } from '../components/ServiceCard';
import { ServiceCardSkeleton } from '../components/LoadingSkeleton';

export function BrowseServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';
  const initialSort = searchParams.get('sort') || 'featured';

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState(initialSort);

  const [services, setServices] = useState<SalonService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Keep local state in sync when URL query changes (e.g. clicking footer category)
  useEffect(() => {
    const urlCat = searchParams.get('category') || 'all';
    setCategory(urlCat);
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const updateUrl = useCallback(
    (next: { category: string; search: string; sort: string }) => {
      const params = new URLSearchParams();
      if (next.category && next.category !== 'all') params.set('category', next.category);
      if (next.search) params.set('search', next.search);
      if (next.sort && next.sort !== 'featured') params.set('sort', next.sort);
      setSearchParams(params, { replace: true });
    },
    [setSearchParams]
  );

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (category && category !== 'all') qs.set('category', category);
      if (sort && sort !== 'featured') qs.set('sort', sort);
      const data = await apiRequest<{ services: SalonService[] }>(
        `/api/services${qs.toString() ? `?${qs.toString()}` : ''}`
      );
      setServices(data.services);
    } catch (err) {
      setError((err as Error).message || 'Failed to load salon services.');
    } finally {
      setLoading(false);
    }
  }, [category, debouncedSearch, sort]);

  useEffect(() => {
    void fetchServices();
  }, [fetchServices]);

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    updateUrl({ category: nextCategory, search: debouncedSearch, sort });
  };

  const handleSortChange = (nextSort: string) => {
    setSort(nextSort);
    updateUrl({ category, search: debouncedSearch, sort: nextSort });
  };

  const handleReset = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('all');
    setSort('featured');
    setSearchParams({}, { replace: true });
  };

  const hasFilters = Boolean(debouncedSearch || category !== 'all' || sort !== 'featured');

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-[#DFE4E1] pb-8">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-[#161A18] sm:text-5xl">
          Salon Services
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4B5650] sm:text-base">
          Browse our active treatment menu. Sign in when you are ready to view full details and
          request an appointment slot.
        </p>
      </div>

      {/* Search & Sort Toolbar */}
      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#69746E]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              updateUrl({ category, search: e.target.value.trim(), sort });
            }}
            placeholder="Search services by name…"
            aria-label="Search services by name"
            className="h-11 w-full rounded border border-[#DFE4E1] bg-white pl-10 pr-9 text-sm text-[#161A18] placeholder:text-[#69746E] focus:border-[#1C3D31]"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setDebouncedSearch('');
                updateUrl({ category, search: '', sort });
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#69746E] hover:bg-[#F1F3F2] hover:text-[#161A18]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="service-sort" className="shrink-0 text-sm text-[#4B5650]">
            Sort by
          </label>
          <select
            id="service-sort"
            value={sort}
            onChange={(e) => handleSortChange(e.target.value)}
            className="h-11 rounded border border-[#DFE4E1] bg-white px-3 pr-8 text-sm text-[#161A18] focus:border-[#1C3D31]"
          >
            <option value="featured">Featured order</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div
        className="mt-5 flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter services by category"
      >
        <button
          type="button"
          onClick={() => handleCategoryChange('all')}
          className={`whitespace-nowrap rounded border px-3.5 py-2 text-xs font-medium transition-colors ${
            category === 'all'
              ? 'border-[#1C3D31] bg-[#1C3D31] text-white'
              : 'border-[#DFE4E1] bg-white text-[#4B5650] hover:border-[#BFC9C3] hover:text-[#161A18]'
          }`}
        >
          All Categories
        </button>
        {SERVICE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleCategoryChange(cat)}
            className={`whitespace-nowrap rounded border px-3.5 py-2 text-xs font-medium transition-colors ${
              category === cat
                ? 'border-[#1C3D31] bg-[#1C3D31] text-white'
                : 'border-[#DFE4E1] bg-white text-[#4B5650] hover:border-[#BFC9C3] hover:text-[#161A18]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Result Count */}
      <div className="mt-6 flex items-center justify-between text-xs text-[#69746E]">
        <p className="font-mono-num">
          {loading
            ? 'Loading services…'
            : `Showing ${services.length} active ${services.length === 1 ? 'service' : 'services'}`}
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={handleReset}
            className="font-medium text-[#1C3D31] underline underline-offset-2 hover:text-[#142D24]"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Results Grid */}
      {error ? (
        <div className="mt-8 rounded-md border border-[#F0C7CF] bg-[#FCECEC]/60 p-8 text-center">
          <p className="text-sm font-medium text-[#881337]">{error}</p>
          <button
            type="button"
            onClick={fetchServices}
            className="mt-4 rounded border border-[#DFE4E1] bg-white px-4 py-2 text-sm font-medium text-[#161A18] hover:bg-[#F1F3F2]"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, idx) => <ServiceCardSkeleton key={idx} />)
            : services.map((service) => <ServiceCard key={service._id} service={service} />)}
        </div>
      )}

      {!loading && !error && services.length === 0 && (
        <div className="mt-10 rounded-md border border-[#DFE4E1] bg-white p-12 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#161A18]">
            No matching services found
          </h2>
          <p className="mt-2 text-sm text-[#4B5650]">
            Try clearing your search term or selecting a different treatment category.
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="mt-5 rounded bg-[#1C3D31] px-4 py-2 text-sm font-medium text-white hover:bg-[#142D24]"
            >
              Show all services
            </button>
          )}
        </div>
      )}
    </div>
  );
}

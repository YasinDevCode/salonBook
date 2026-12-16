import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { formatCurrency, formatDuration, type SalonService } from '../shared/types';
import { ServiceMedia } from './ServiceMedia';

interface ServiceCardProps {
  service: SalonService;
}

export function ServiceCard({ service }: ServiceCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-md border border-[#DFE4E1] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#BFC9C3]">
      <Link
        to={`/services/${service._id}`}
        className="block aspect-[4/3] w-full overflow-hidden bg-[#EAEFED]"
        aria-label={`View details for ${service.serviceName}`}
      >
        <ServiceMedia
          src={service.image}
          alt={service.serviceName}
          category={service.category}
          imgClassName="transition-transform duration-200 ease-out group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-[#69746E]">
          <span className="truncate">{service.category}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0 font-mono-num">{formatDuration(service.duration)}</span>
        </div>

        <h3 className="mt-2 text-base font-semibold leading-snug text-[#161A18]">
          <Link
            to={`/services/${service._id}`}
            className="transition-colors hover:text-[#1C3D31]"
          >
            {service.serviceName}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-[#4B5650]">
          {service.description}
        </p>

        <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#ECEFED] pt-4">
          <span className="font-mono-num text-[15px] font-medium text-[#161A18]">
            {formatCurrency(service.price)}
          </span>
          <Link
            to={`/services/${service._id}`}
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#1C3D31] transition-colors hover:text-[#142D24]"
          >
            View Details
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}

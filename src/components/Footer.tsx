import { Link } from 'react-router-dom';
import { SERVICE_CATEGORIES } from '../shared/types';
import { useAuth } from '../context/AuthContext';

export function Footer() {
  const { user } = useAuth();
  const dashboardPath = user?.role === 'admin' ? '/dashboard/admin' : '/dashboard/customer';

  return (
    <footer className="border-t border-[#DFE4E1] bg-[#161A18] text-[#D8DFDB]">
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link
              to="/"
              className="font-display text-2xl font-semibold tracking-wide text-white"
            >
              SalonBook
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#A8B3AD]">
              Thoughtful hair, skincare, nail, and restorative spa treatments scheduled at your
              pace with transparent pricing and verified online checkout.
            </p>
            <div className="mt-5 flex items-center gap-4 text-xs font-medium text-[#C4CEC8]">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-white"
              >
                Instagram
              </a>
              <span aria-hidden="true" className="text-[#4B5650]">
                ·
              </span>
              <a
                href="https://pinterest.com"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-white"
              >
                Pinterest
              </a>
              <span aria-hidden="true" className="text-[#4B5650]">
                ·
              </span>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-white"
              >
                Facebook
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-white">Navigation</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#A8B3AD]">
              <li>
                <Link to="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/services" className="transition-colors hover:text-white">
                  Browse Services
                </Link>
              </li>
              {user ? (
                <li>
                  <Link to={dashboardPath} className="transition-colors hover:text-white">
                    My Dashboard
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link to="/sign-in" className="transition-colors hover:text-white">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/sign-up" className="transition-colors hover:text-white">
                      Create Account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Popular Categories */}
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-white">Treatments</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#A8B3AD]">
              {SERVICE_CATEGORIES.slice(0, 5).map((cat) => (
                <li key={cat}>
                  <Link
                    to={`/services?category=${encodeURIComponent(cat)}`}
                    className="transition-colors hover:text-white"
                  >
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Hours */}
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-white">Visit the Salon</h2>
            <address className="mt-4 space-y-2.5 text-sm not-italic leading-relaxed text-[#A8B3AD]">
              <p>214 Mercer Courtyard, Suite 3B, Portland, OR 97205</p>
              <p>
                <a href="tel:+15035550194" className="transition-colors hover:text-white">
                  +1 (503) 555-0194
                </a>
                <br />
                <a href="mailto:hello@salonbook.studio" className="transition-colors hover:text-white">
                  hello@salonbook.studio
                </a>
              </p>
              <div className="pt-1 text-xs leading-relaxed text-[#8E9A93]">
                <p>Tue – Fri: 9:00 AM – 8:00 PM</p>
                <p>Sat – Sun: 9:30 AM – 6:30 PM</p>
                <p>Monday: Closed</p>
              </div>
            </address>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-[#2A312D] pt-6 text-xs text-[#8E9A93] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} SalonBook. All rights reserved.</p>
          <p>Appointments confirmed by our studio desk prior to payment.</p>
        </div>
      </div>
    </footer>
  );
}

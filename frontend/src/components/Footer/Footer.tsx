import { Link } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa";
const Footer = () => (
  <footer className="mt-0 bg-[#0d2d4d] text-white">
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
      <div>
        <p className="text-2xl font-semibold tracking-tight">Medicare</p>
        <p className="mt-4 max-w-sm text-sm leading-6 text-blue-100">
          A clearer way to discover doctors, explore healthcare services, and
          manage your care journey.
        </p>
        <Link
          to="/doctors"
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-blue-200"
        >
          Find a doctor <FaArrowRight />
        </Link>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-200">
          Explore
        </p>
        <div className="mt-4 flex flex-col gap-3 text-sm text-blue-50">
          <Link className="transition hover:text-white" to="/">
            Home
          </Link>
          <Link className="transition hover:text-white" to="/doctors">
            Find a doctor
          </Link>
          <Link className="transition hover:text-white" to="/services">
            Healthcare services
          </Link>
        </div>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-200">
          Support
        </p>
        <p className="mt-4 max-w-xs text-sm leading-6 text-blue-100">
          Questions about appointments or your care? Send a message to our
          support team.
        </p>
        <Link
          className="mt-4 inline-block text-sm font-semibold text-white underline decoration-blue-300 underline-offset-4 hover:text-blue-200"
          to="/contact"
        >
          Contact Medicare
        </Link>
      </div>
    </div>
    <div className="border-t border-white/10">
      <div className="mx-auto max-w-7xl px-5 py-4 text-xs text-blue-200 sm:px-8">
        © {new Date().getFullYear()} Medicare. All rights reserved.
      </div>
    </div>
  </footer>
);
export default Footer;

import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { BiMenu, BiX } from "react-icons/bi";
import { FaArrowRight } from "react-icons/fa";
import { toast } from "sonner";
import logo from "../../assets/images/logo.png";
import Button from "../ui/Button";
import { clearSession, getStoredUser } from "../../utils/auth";
import { useLogoutMutation } from "../../app/auth/authApi";
interface NavLinkItem {
  path: string;
  display: string;
}
const publicLinks: NavLinkItem[] = [
  { path: "/", display: "Home" },
  { path: "/doctors", display: "Find a Doctor" },
  { path: "/services", display: "Services" },
  { path: "/contact", display: "Contact" },
];
interface StoredUser {
  [key: string]: unknown;
  role?: string;
  fullName?: string;
}
const Header = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<StoredUser | null>(getStoredUser());
  const [logout] = useLogoutMutation();
  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    window.addEventListener("medicare-auth", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("medicare-auth", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const dashboardPath = user?.role === "admin" ? "/admin" : "/dashboard";
  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } catch {
      /* client-side logout still proceeds */
    }
    clearSession();
    toast.success("You have been signed out");
    navigate("/");
  };
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-[0_3px_18px_rgba(19,48,78,.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-5 px-4 sm:px-8">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5"
            aria-label="Medicare home"
          >
            <img src={logo} alt="Medicare" className="h-10 w-auto" />
            <span className="hidden border-l border-slate-200 pl-2 text-[10px] font-semibold uppercase leading-4 tracking-[.12em] text-slate-400 sm:block">
              Care, made
              <br />
              clearer
            </span>
          </Link>
          <nav
            className="hidden h-full items-center gap-1 md:flex"
            aria-label="Main navigation"
          >
            {publicLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                className={({ isActive }) =>
                  "relative inline-flex h-full items-center px-3 text-sm font-semibold transition " +
                  (isActive
                    ? "text-blue-700 after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-blue-700"
                    : "text-slate-600 hover:text-blue-700")
                }
              >
                {link.display}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2.5 md:flex">
            {user ? (
              <>
                <Link to={dashboardPath}>
                  <Button variant="secondary" className="rounded-full px-4">
                    {user.role === "admin" ? "Admin" : "Dashboard"}
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  className="rounded-full px-4"
                  onClick={handleLogout}
                >
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline" className="rounded-full px-4">
                    Log in
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button className="rounded-full px-5">
                    Get started <FaArrowRight />
                  </Button>
                </Link>
              </>
            )}
          </div>
          <button
            className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 text-[#142744] transition hover:bg-slate-50 md:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <BiMenu className="h-7 w-7" />
          </button>
        </div>
      </header>
      {open && (
        <div
          className="fixed inset-0 z-[60] bg-[#10243f]/45 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
        >
          <aside
            className="absolute right-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-white p-6 shadow-2xl"
            onClick={(e: React.MouseEvent) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <Link to="/" onClick={() => setOpen(false)}>
                <img src={logo} alt="Medicare" className="h-10 w-auto" />
              </Link>
              <button
                className="grid h-10 w-10 place-items-center rounded-xl bg-slate-50"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
              >
                <BiX className="h-7 w-7" />
              </button>
            </div>
            <nav
              className="mt-6 flex flex-col gap-2"
              aria-label="Mobile navigation"
            >
              {publicLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  end={link.path === "/"}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    "rounded-xl px-4 py-3 text-base font-semibold " +
                    (isActive
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-700 hover:bg-slate-50")
                  }
                >
                  {link.display}
                </NavLink>
              ))}
            </nav>
            <div className="mt-auto grid gap-3 border-t border-slate-100 pt-5">
              {user ? (
                <>
                  <Link to={dashboardPath} onClick={() => setOpen(false)}>
                    <Button variant="secondary" className="w-full">
                      Dashboard
                    </Button>
                  </Link>
                  <Button variant="outline" onClick={handleLogout}>
                    Logout
                  </Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)}>
                    <Button variant="outline" className="w-full">
                      Log in
                    </Button>
                  </Link>
                  <Link to="/signup" onClick={() => setOpen(false)}>
                    <Button className="w-full">
                      Get started <FaArrowRight />
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
export default Header;

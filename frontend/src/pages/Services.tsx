import { Link } from "react-router-dom";
import { FaArrowRight, FaHeartbeat, FaStethoscope } from "react-icons/fa";
import { FiActivity, FiHeart, FiShield, FiPlus } from "react-icons/fi";
import type { IconType } from "react-icons";
import Card from "../components/ui/Card";
import Skeleton from "../components/ui/Skeleton";
import {
  useGetServicesQuery,
  useGetSpecialtiesQuery,
} from "../app/auth/authApi";
import EmptyState from "../components/ui/EmptyState";
import Button from "../components/ui/Button";
interface Service {
  _id: string;
  name: string;
  description?: string;
  category?: string;
}
const serviceIcons: IconType[] = [FiHeart, FiActivity, FiShield, FiPlus];
const Services = () => {
  const { data, isLoading, isError, refetch } = useGetServicesQuery();
  const { data: specialtiesData } = useGetSpecialtiesQuery();
  const services: Service[] = data?.data || [];
  const specialties = specialtiesData?.data || [];
  return (
    <div className="min-h-[70vh] bg-[#f5f8fc] pb-16">
      <section className="relative overflow-hidden bg-[#123b64] text-white">
        <div className="absolute -right-20 -top-44 h-[30rem] w-[30rem] rounded-full border-[60px] border-white/5" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-5 py-14 sm:px-8 sm:py-20 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-200">
              Care beyond the appointment
            </p>
            <h1 className="mt-3 max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Healthcare services, thoughtfully connected.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-blue-100">
              Explore services available through Medicare and find a specialist
              who can help you take the next step.
            </p>
            <Link to="/doctors">
              <Button
                variant="secondary"
                className="mt-7 min-h-12 rounded-full px-6"
              >
                Find a specialist <FaArrowRight />
              </Button>
            </Link>
          </div>
          <div className="hidden h-48 w-48 place-items-center rounded-full border border-white/20 bg-white/10 text-white/90 md:grid">
            <FaHeartbeat className="h-20 w-20" />
          </div>
        </div>
      </section>
      <main className="mx-auto max-w-7xl px-5 pt-10 sm:px-8">
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-700">
            Our services
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#142744] sm:text-3xl">
            Explore available care
          </h2>
          <p className="mt-2 max-w-2xl text-slate-500">
            Each service connects to the existing Medicare doctor directory.
          </p>
        </div>
        {isLoading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Skeleton key={n} className="h-64 rounded-3xl" />
            ))}
          </div>
        )}
        {isError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center"
          >
            <p className="text-red-700">Unable to load services.</p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => refetch()}
            >
              Retry
            </Button>
          </div>
        )}
        {!isLoading && !isError && services.length === 0 && (
          <div className="rounded-3xl bg-white p-8">
            <EmptyState
              title="No services available"
              description="Please check again later."
            />
          </div>
        )}
        {!isLoading && !isError && services.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service, index) => {
              const Icon = serviceIcons[index % serviceIcons.length] ?? FiHeart;
              return (
                <Card
                  key={service._id}
                  className="group flex min-h-[260px] flex-col rounded-3xl border-slate-200 p-6 shadow-[0_8px_28px_rgba(24,50,82,.05)] transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_20px_42px_rgba(24,50,82,.11)] sm:p-7"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {service.category || "Healthcare"}
                    </span>
                  </div>
                  <h3 className="mt-6 text-xl font-semibold tracking-tight text-[#142744]">
                    {service.name}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-slate-500">
                    {service.description ||
                      "Connect with a Medicare specialist to learn more."}
                  </p>
                  <Link
                    to={
                      "/doctors?specialization=" +
                      encodeURIComponent(service.name)
                    }
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700"
                  >
                    Find a specialist{" "}
                    <FaArrowRight className="transition group-hover:translate-x-1" />
                  </Link>
                </Card>
              );
            })}
          </div>
        )}
        {specialties.length > 0 && (
          <section className="mt-16">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-700">
                  Meet the specialists
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#142744] sm:text-3xl">
                  Browse by specialty
                </h2>
              </div>
              <FaStethoscope className="mb-1 h-7 w-7 text-blue-700" />
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {specialties.map((specialty) => (
                <Link
                  key={specialty._id}
                  to={
                    "/doctors?specialization=" +
                    encodeURIComponent(specialty.name)
                  }
                >
                  <Card className="group flex h-full items-center justify-between gap-3 rounded-2xl border-slate-200 p-5 transition hover:border-blue-200 hover:shadow-md">
                    <span>
                      <span className="font-semibold text-[#142744]">
                        {specialty.name}
                      </span>
                      {specialty.description && (
                        <span className="mt-1 block text-sm text-slate-500">
                          {specialty.description}
                        </span>
                      )}
                    </span>
                    <FaArrowRight className="shrink-0 text-blue-700 transition group-hover:translate-x-1" />
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
export default Services;

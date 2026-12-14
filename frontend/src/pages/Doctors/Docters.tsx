import { useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { FiSliders, FiSearch, FiMapPin } from "react-icons/fi";
import { FaStethoscope } from "react-icons/fa";
import DoctorCard from "../../components/doctors/DoctorCard";
import Skeleton from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import {
  useGetAlldoctorsQuery,
  useGetSpecialtiesQuery,
} from "../../app/auth/authApi";
interface DoctorFilterForm {
  search: string;
  specialization: string;
  location: string;
  available: string;
}
interface QueryParams {
  [key: string]: string | number | undefined;
  search?: string;
  specialization?: string;
  location?: string;
  available?: string;
}
const Doctors = () => {
  const [params, setParams] = useSearchParams();
  const pageSize = 6;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [form, setForm] = useState<DoctorFilterForm>({
    search: params.get("search") || "",
    specialization: params.get("specialization") || "",
    location: params.get("location") || "",
    available: params.get("available") || "",
  });
  const query = useMemo<QueryParams>(
    () => ({
      search: params.get("search") || undefined,
      specialization: params.get("specialization") || undefined,
      location: params.get("location") || undefined,
      available: params.get("available") || undefined,
    }),
    [params],
  );
  const { data, isLoading, isError, error, refetch } =
    useGetAlldoctorsQuery(query);
  const { data: specialtiesData } = useGetSpecialtiesQuery();
  const doctors = data?.data || [];
  const specialties = specialtiesData?.data || [];
  const pageCount = Math.ceil(doctors.length / pageSize);
  const visibleDoctors = doctors.slice((page - 1) * pageSize, page * pageSize);
  const setPage = (nextPage: number) => {
    const nextParams = new URLSearchParams(params);
    if (nextPage <= 1) nextParams.delete("page");
    else nextParams.set("page", String(nextPage));
    setParams(nextParams);
  };
  const apply = (e: FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    Object.entries(form).forEach(([k, v]) => v && next.set(k, v));
    setParams(next);
  };
  const clear = () => {
    setForm({ search: "", specialization: "", location: "", available: "" });
    setParams({});
  };
  const errorMessage =
    typeof error === "object" &&
    error !== null &&
    "data" in error &&
    typeof error.data === "object" &&
    error.data !== null &&
    "message" in error.data &&
    typeof error.data.message === "string"
      ? error.data.message
      : "Unable to load doctors";
  return (
    <div className="min-h-[70vh] bg-[#f5f8fc] pb-16">
      <section className="bg-[#123b64] text-white">
        <div className="mx-auto max-w-7xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-200">
            Medicare directory
          </p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
            <div>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
                Find a doctor
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-blue-100">
                Compare specialties and clinic details, then choose the right
                clinician for your care.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm text-blue-50">
              <span className="font-semibold text-white">{doctors.length}</span>{" "}
              doctor{doctors.length === 1 ? "" : "s"} in this search
            </div>
          </div>
        </div>
      </section>
      <div className="mx-auto -mt-14 max-w-7xl px-4 sm:px-8">
        <Card className="rounded-3xl border-slate-200 p-5 shadow-[0_18px_48px_rgba(18,44,75,.12)] sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-700">
                Search clinicians
              </p>
              <h2 className="mt-1 text-xl font-semibold text-[#142744]">
                Refine your search
              </h2>
            </div>
            <FiSliders className="h-5 w-5 text-blue-700" />
          </div>
          <form
            onSubmit={apply}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.25fr_1fr_1fr_1fr_auto_auto]"
          >
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-500">
                Name or keyword
              </span>
              <span className="relative block">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  list="doctor-suggestions"
                  aria-label="Search doctor name or specialty"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  placeholder="Doctor or specialty"
                  value={form.search}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setForm({ ...form, search: e.target.value })
                  }
                />
              </span>
            </label>
            <datalist id="doctor-suggestions">
              {doctors.map((d) => (
                <option key={d._id} value={d.fullName} />
              ))}
            </datalist>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-500">
                Specialty
              </span>
              <select
                aria-label="Filter by specialization"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                value={form.specialization}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  setForm({ ...form, specialization: e.target.value })
                }
              >
                <option value="">All specialties</option>
                {specialties.map((item) => (
                  <option key={item._id} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-500">
                City or clinic
              </span>
              <span className="relative block">
                <FiMapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  aria-label="Filter by location"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  placeholder="Enter location"
                  value={form.location}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setForm({ ...form, location: e.target.value })
                  }
                />
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-500">
                Availability
              </span>
              <select
                aria-label="Filter by availability"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                value={form.available}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  setForm({ ...form, available: e.target.value })
                }
              >
                <option value="">Any availability</option>
                <option value="true">Accepting appointments</option>
              </select>
            </label>
            <Button
              type="submit"
              className="mt-auto min-h-[46px] rounded-xl px-4"
            >
              <FiSliders /> Apply
            </Button>
            <Button
              type="button"
              variant="outline"
              className="mt-auto min-h-[46px] rounded-xl px-4"
              onClick={clear}
            >
              Clear
            </Button>
          </form>
        </Card>
      </div>
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-8">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-700">
              Directory
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#142744]">
              Doctors for your care
            </h2>
          </div>
          <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
            <FaStethoscope className="text-blue-700" /> Choose a profile to
            learn more
          </div>
        </div>
        {isLoading && (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Skeleton key={n} className="h-[440px] rounded-3xl" />
            ))}
          </div>
        )}
        {isError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center"
          >
            <p className="text-red-700">{errorMessage}</p>
            <Button
              className="mt-4"
              variant="outline"
              onClick={() => refetch()}
            >
              Retry
            </Button>
          </div>
        )}
        {!isLoading && !isError && doctors.length === 0 && (
          <div className="rounded-3xl bg-white p-8">
            <EmptyState
              title="No doctors match these filters"
              description="Try another specialty or city."
            />
          </div>
        )}
        {!isLoading && !isError && doctors.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {visibleDoctors.map((doctor) => (
              <DoctorCard key={doctor._id} doctor={doctor} />
            ))}
          </div>
        )}
        {!isLoading && !isError && pageCount > 1 && (
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Button
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage(Math.max(1, page - 1))}
            >
              Previous
            </Button>
            <span className="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm">
              Page {page} of {pageCount}
            </span>
            <Button
              variant="outline"
              disabled={page === pageCount}
              onClick={() => setPage(Math.min(pageCount, page + 1))}
            >
              Next
            </Button>
          </div>
        )}
      </section>
    </div>
  );
};
export default Doctors;

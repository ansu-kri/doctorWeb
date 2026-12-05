import { useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { FiSliders } from "react-icons/fi";
import DoctorCard from "../../components/doctors/DoctorCard";
import Skeleton from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";
import Button from "../../components/ui/Button";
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
    [params]
  );

  const { data, isLoading, isError, error, refetch } = useGetAlldoctorsQuery(query);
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

  return (
    <div className="mx-auto max-w-[1440px] px-0 py-2 sm:py-4">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">Care directory</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#142744] sm:text-[28px]">Find a doctor</h2>
        <p className="mt-2 text-sm text-slate-500">
          Filter by specialty, city, and doctors currently accepting visits.
        </p>
      </div>

      <form
        onSubmit={apply}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_24px_rgba(15,35,65,0.04)] md:grid-cols-2 xl:grid-cols-5"
      >
        <input
          list="doctor-suggestions"
          aria-label="Search doctor name or specialty"
          className="min-w-0 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          placeholder="Search name or specialty"
          value={form.search}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setForm({ ...form, search: e.target.value })
          }
        />
        <datalist id="doctor-suggestions">
          {doctors.map((d) => (
            <option key={d._id} value={d.fullName} />
          ))}
        </datalist>
        <select
          aria-label="Filter by specialization"
          className="min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          value={form.specialization}
          onChange={(e: ChangeEvent<HTMLSelectElement>) =>
            setForm({ ...form, specialization: e.target.value })
          }
        >
          <option value="">Specialization</option>
          {specialties.map((item) => (
            <option key={item._id} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
        <input
          aria-label="Filter by location"
          className="min-w-0 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          placeholder="Location"
          value={form.location}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setForm({ ...form, location: e.target.value })
          }
        />
        <select
          aria-label="Filter by availability"
          className="min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          value={form.available}
          onChange={(e: ChangeEvent<HTMLSelectElement>) =>
            setForm({ ...form, available: e.target.value })
          }
        >
          <option value="">Availability</option>
          <option value="true">Accepting appointments</option>
        </select>
        <Button type="submit" className="min-h-11"><FiSliders aria-hidden="true" /> Apply filters</Button>
      </form>

      {isLoading && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} className="h-96" />
          ))}
        </div>
      )}
      {isError && (
        <div role="alert" className="mt-6 rounded-xl border border-red-100 bg-red-50 p-5 text-center">
          <p className="text-red-700">
            {typeof error === "object" &&
            error !== null &&
            "data" in error &&
            typeof error.data === "object" &&
            error.data !== null &&
            "message" in error.data &&
            typeof error.data.message === "string"
              ? error.data.message
              : "Unable to load doctors"}
          </p>
          <Button className="mt-4" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}
      {!isLoading && !isError && doctors.length === 0 && (
        <div className="mt-6">
          <EmptyState
            title="No doctors match these filters"
            description="Try another specialty or city."
          />
        </div>
      )}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleDoctors.map((doctor) => (
          <DoctorCard key={doctor._id} doctor={doctor} />
        ))}
      </div>
      {!isLoading && !isError && pageCount > 1 && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button
            variant="outline"
            disabled={page === 1}
            onClick={() => setPage(Math.max(1, page - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-500">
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
    </div>
  );
};

export default Doctors;
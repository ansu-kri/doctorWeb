import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaHeartbeat,
  FaHospital,
  FaUserMd,
} from "react-icons/fa";
import { FiActivity, FiSearch } from "react-icons/fi";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import DoctorCard from "../components/doctors/DoctorCard";
import Skeleton from "../components/ui/Skeleton";
import {
  useGetAlldoctorsQuery,
  useGetPublicStatsQuery,
  useGetServicesQuery,
  useGetSpecialtiesQuery,
} from "../app/auth/authApi";
import hero from "../assets/images/hero-img01.png";
import doctor2 from "../assets/images/doctor-img05.png";
import feature from "../assets/images/feature-img.png";
import about from "../assets/images/doctor-image04.png";
interface QueryState {
  search: string;
  specialization: string;
  location: string;
}
const Home = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState<QueryState>({
    search: "",
    specialization: "",
    location: "",
  });
  const { data: doctorsData, isLoading: doctorsLoading } =
    useGetAlldoctorsQuery();
  const { data: specialtiesData } = useGetSpecialtiesQuery();
  const { data: servicesData } = useGetServicesQuery();
  const { data: statsData } = useGetPublicStatsQuery();
  const doctors = doctorsData?.data || [];
  const specialties = specialtiesData?.data || [];
  const services = (servicesData?.data || []).slice(0, 6);
  const featured = useMemo(() => doctors.slice(0, 3), [doctors]);
  const searchDoctors = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    navigate("/doctors?" + params.toString());
  };
  const stats = [
    { value: statsData?.data?.doctors, label: "Doctors in our directory" },
    { value: statsData?.data?.patients, label: "Patients cared for" },
  ];
  const benefits = [
    {
      Icon: FaUserMd,
      title: "Care that fits you",
      copy: "Explore clinicians by specialty and location, then choose the right next step.",
    },
    {
      Icon: FaHeartbeat,
      title: "A clearer care journey",
      copy: "Keep appointments and follow-up details together in your Medicare account.",
    },
    {
      Icon: FaHospital,
      title: "Services in one place",
      copy: "Browse available healthcare services and connect with a matching specialist.",
    },
  ];
  return (
    <div className="overflow-hidden bg-[#f5f8fc] text-[#142744]">
      <section className="relative overflow-hidden bg-[#edf4fb]">
        <div
          className="absolute -right-28 -top-36 h-[34rem] w-[34rem] rounded-full bg-white/70"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 pb-20 pt-12 sm:px-8 lg:min-h-[590px] lg:grid-cols-[1.03fr_.97fr] lg:gap-4 lg:py-16">
          <div className="relative z-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-xs font-bold uppercase tracking-[.15em] text-blue-700 shadow-sm">
              <FiActivity /> Better care starts here
            </div>
            <h1 className="max-w-2xl text-[2.65rem] font-semibold leading-[1.08] tracking-[-.045em] text-[#10243f] sm:text-6xl">
              Healthcare that feels{" "}
              <span className="text-blue-700">closer.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Find a doctor, explore healthcare services, and book an
              appointment with a little more confidence and a lot less friction.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/doctors">
                <Button className="min-h-12 rounded-full px-6">
                  Find a doctor <FaArrowRight />
                </Button>
              </Link>
              <Link to="/services">
                <Button
                  variant="outline"
                  className="min-h-12 rounded-full border-slate-300 px-6"
                >
                  Explore services
                </Button>
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-blue-100 pt-6">
              {stats.map(({ value, label }) => (
                <div key={label}>
                  <p className="text-2xl font-bold tracking-tight text-[#10243f]">
                    {value == null ? "—" : value.toLocaleString("en-IN") + "+"}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="relative mx-auto flex w-full max-w-[560px] items-center justify-center lg:justify-end">
            <div className="absolute right-2 top-3 h-64 w-64 rounded-full bg-[#dbeafe] sm:right-8 sm:h-80 sm:w-80" />
            <img
              src={hero}
              alt="Doctor speaking with a patient"
              className="relative z-10 h-[340px] w-[min(68vw,300px)] rounded-[44%_44%_28px_28px] object-cover object-top shadow-[0_28px_60px_rgba(34,70,110,.18)] sm:h-[420px] sm:w-[340px]"
            />
            <div className="relative z-10 ml-3 hidden flex-col gap-4 sm:flex">
              <img
                src={feature}
                alt="Healthcare team supporting patients"
                className="h-44 w-44 rounded-3xl object-cover shadow-xl"
              />
              <img
                src={doctor2}
                alt="Doctor in a clinic"
                className="h-48 w-44 rounded-3xl object-cover shadow-xl"
              />
            </div>
            <div className="absolute bottom-5 left-0 z-20 max-w-[225px] rounded-2xl border border-white bg-white p-4 shadow-xl sm:bottom-10 sm:left-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Your next step
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                Search care that works for you
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="relative z-20 mx-auto -mt-8 max-w-6xl px-4 sm:px-8">
        <Card className="rounded-3xl border-slate-100 p-4 shadow-[0_20px_50px_rgba(25,55,90,.12)] sm:p-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#142744]">
            <FiSearch className="text-blue-700" /> Find care in the Medicare
            directory
          </div>
          <form
            onSubmit={searchDoctors}
            className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]"
          >
            <label>
              <span className="mb-1 block text-xs font-semibold text-slate-500">
                Doctor
              </span>
              <input
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                placeholder="Name"
                value={query.search}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setQuery({ ...query, search: e.target.value })
                }
              />
            </label>
            <label>
              <span className="mb-1 block text-xs font-semibold text-slate-500">
                Specialty
              </span>
              <select
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                value={query.specialization}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  setQuery({ ...query, specialization: e.target.value })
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
            <label>
              <span className="mb-1 block text-xs font-semibold text-slate-500">
                Location
              </span>
              <input
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                placeholder="City or clinic"
                value={query.location}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setQuery({ ...query, location: e.target.value })
                }
              />
            </label>
            <Button
              type="submit"
              className="mt-auto min-h-[46px] rounded-xl px-6"
            >
              Search
            </Button>
          </form>
        </Card>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-700">
              Explore care
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Find the right specialty
            </h2>
            <p className="mt-3 max-w-xl text-slate-500">
              Start with the kind of care you need. Your next appointment is a
              few steps away.
            </p>
          </div>
          <Link
            to="/doctors"
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700"
          >
            Browse all doctors <FaArrowRight />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {specialties.slice(0, 8).map((item, index) => (
            <Link
              key={item._id}
              to={"/doctors?specialization=" + encodeURIComponent(item.name)}
            >
              <Card className="group flex h-full min-h-36 items-start gap-4 rounded-2xl border-slate-200/80 p-5 transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700">
                  0{index + 1}
                </span>
                <span>
                  <span className="block font-semibold text-[#142744] group-hover:text-blue-700">
                    {item.name}
                  </span>
                  <span className="mt-2 line-clamp-2 block text-sm leading-5 text-slate-500">
                    {item.description || "Explore doctors in this specialty."}
                  </span>
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-700">
                Meet your care team
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Doctors to know
              </h2>
              <p className="mt-3 text-slate-500">
                Browse clinician profiles and choose a doctor for your needs.
              </p>
            </div>
            <Link to="/doctors" className="text-sm font-semibold text-blue-700">
              View directory <FaArrowRight className="ml-1 inline" />
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {doctorsLoading
              ? [1, 2, 3].map((n) => (
                  <Skeleton key={n} className="h-[430px] rounded-3xl" />
                ))
              : featured.map((doctor) => (
                  <DoctorCard key={doctor._id} doctor={doctor} />
                ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-700">
              More ways to feel better
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Healthcare services
            </h2>
          </div>
          <Link to="/services" className="text-sm font-semibold text-blue-700">
            All services <FaArrowRight className="ml-1 inline" />
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {services.slice(0, 3).map((service, index) => (
            <Card
              key={service._id}
              className="rounded-2xl border-slate-200 p-6 transition hover:-translate-y-1 hover:shadow-lg"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700">
                <FiActivity />
              </span>
              <p className="mt-5 text-xs font-bold uppercase tracking-wider text-blue-700">
                {service.category || "Care option 0" + (index + 1)}
              </p>
              <h3 className="mt-2 text-xl font-semibold">{service.name}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {service.description}
              </p>
            </Card>
          ))}
        </div>
      </section>
      <section className="bg-white py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 md:grid-cols-2">
          <div className="relative">
            <img
              src={about}
              alt="Clinician providing care"
              className="h-[390px] w-full rounded-[28px] object-cover object-[center_25%] shadow-xl sm:h-[460px] md:h-[480px] lg:h-[520px]"
            />
            <div className="absolute bottom-4 right-4 rounded-2xl bg-[#102d4d] px-5 py-4 text-white shadow-xl sm:right-6">
              <p className="text-xs uppercase tracking-wider text-blue-200">
                Care, made clearer
              </p>
              <p className="mt-1 font-semibold">
                From discovery to appointment
              </p>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-700">
              A simpler journey
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Care that moves with you
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Find the right provider, understand your options, and keep the
              details of your care close at hand.
            </p>
            <div className="mt-8 space-y-5">
              {benefits.map(({ Icon, title, copy }, i) => (
                <div key={title} className="flex gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                    <Icon />
                  </span>
                  <div>
                    <p className="font-semibold">
                      0{i + 1} · {title}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      {copy}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="px-5 py-16 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-[28px] bg-[#123b64] px-7 py-10 text-white sm:px-12 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-200">
              Start today
            </p>
            <h2 className="mt-2 text-3xl font-semibold">
              Your next step starts here.
            </h2>
            <p className="mt-2 text-blue-100">
              Explore the directory and find care that fits your needs.
            </p>
          </div>
          <Link to="/doctors">
            <Button variant="secondary" className="min-h-12 rounded-full px-6">
              Find a doctor <FaArrowRight />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
};
export default Home;

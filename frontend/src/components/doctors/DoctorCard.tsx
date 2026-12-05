import { Link } from "react-router-dom";
import { FaStar } from "react-icons/fa";
import Card from "../ui/Card";
import Button from "../ui/Button";
import { formatCurrency, mediaUrl } from "../../utils/assets";
import fallback from "../../assets/images/doctor-img01.png";

export interface DoctorCardProps {
  doctor: {
    _id: string;
    fullName: string;
    specialization?: string;
    averageRating?: number | string;
    hospital?: string;
    location?: string;
    ticketPrice?: number | string;
    profilePic?: string;
  };
}

const DoctorCard = ({ doctor }: DoctorCardProps) => {
  const photo = mediaUrl(doctor.profilePic ?? undefined) || fallback;
  return (
    <Card className="flex h-full flex-col p-4 transition duration-200 hover:-translate-y-0.5 hover:border-blue-100 hover:shadow-[0_14px_32px_rgba(15,35,65,0.09)] sm:p-5">
      <img src={photo} alt={doctor.fullName} className="h-48 w-full rounded-xl bg-slate-50 object-cover object-top" />
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="truncate rounded-full bg-[#edf5ff] px-3 py-1 text-xs font-semibold text-[#1769d2]">
          {doctor.specialization || "General Consultation"}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-amber-600">
          <FaStar aria-hidden="true" /> {doctor.averageRating || "New"}
        </span>
      </div>
      <h3 className="mt-3 text-[17px] font-semibold tracking-tight text-[#172a46]">{doctor.fullName}</h3>
      <p className="mt-1 text-sm text-slate-500">
        {doctor.hospital || "Medicare Clinic"} · {doctor.location || "India"}
      </p>
      <p className="mt-3 text-sm font-semibold text-slate-700">{formatCurrency(doctor.ticketPrice)} <span className="font-normal text-slate-500">consultation</span></p>
      <div className="mt-auto flex gap-2 pt-4">
        <Link to={`/doctors/${doctor._id}`} className="flex-1">
          <Button variant="outline" className="min-h-10 w-full px-3">
            View profile
          </Button>
        </Link>
        <Link to={`/book/${doctor._id}`} className="flex-1">
          <Button className="min-h-10 w-full px-3">Book</Button>
        </Link>
      </div>
    </Card>
  );
};

export default DoctorCard;
import { Link } from "react-router-dom";
import { FaStar, FaMapMarkerAlt, FaRegClock } from "react-icons/fa";
import Card from "../ui/Card";
import Button from "../ui/Button";
import { formatCurrency, mediaUrl } from "../../utils/assets";
import fallback from "../../assets/images/doctor-img01.png";
import fallbackTwo from "../../assets/images/doctor-img02.png";
import fallbackThree from "../../assets/images/doctor-img03.png";
import fallbackFour from "../../assets/images/doctor-img05.png";
import fallbackFive from "../../assets/images/doctor-image04.png";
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
  const fallbackImages = [fallback, fallbackTwo, fallbackThree, fallbackFour, fallbackFive];
  const fallbackIndex = Array.from(doctor.fullName).reduce((sum, character) => sum + character.charCodeAt(0), 0) % fallbackImages.length;
  const fallbackPhoto = fallbackImages[fallbackIndex] ?? fallback;
  const photo = mediaUrl(doctor.profilePic ?? undefined) || fallbackPhoto;
  return (
    <Card className="group flex h-full flex-col overflow-hidden rounded-3xl border-slate-200 bg-white shadow-[0_10px_32px_rgba(24,50,82,.06)] transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_20px_46px_rgba(24,50,82,.14)]">
      <Link
        to={"/doctors/" + doctor._id}
        className="relative block overflow-hidden bg-[#eef4fa]"
      >
        <img
          src={photo}
          alt={doctor.fullName}
          className="h-56 w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = fallbackPhoto;
          }}
        />
        <span className="absolute bottom-3 left-3 rounded-full border border-white/80 bg-white/95 px-3 py-1.5 text-xs font-semibold text-blue-800 shadow-sm">
          {doctor.specialization || "General consultation"}
        </span>
        {Number(doctor.averageRating) > 0 && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-amber-700 shadow-sm">
            <FaStar /> {doctor.averageRating}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.13em] text-blue-700">
            Medicare doctor
          </p>
          <Link
            to={"/doctors/" + doctor._id}
            className="mt-1 block text-xl font-semibold tracking-tight text-[#142744] hover:text-blue-700"
          >
            {doctor.fullName}
          </Link>
        </div>
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-500">
          <p className="flex items-start gap-2">
            <FaMapMarkerAlt className="mt-1 shrink-0 text-blue-600" />
            <span>
              {doctor.hospital || "Clinic details available on profile"}
              {doctor.location ? " · " + doctor.location : ""}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <FaRegClock className="shrink-0 text-blue-600" />
            <span>View profile for appointment availability</span>
          </p>
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Consultation fee
            </p>
            <p className="mt-1 font-semibold text-[#142744]">
              {doctor.ticketPrice == null || doctor.ticketPrice === ""
                ? "Fee not listed"
                : formatCurrency(doctor.ticketPrice)}
            </p>
          </div>
          <Link to={"/book/" + doctor._id}>
            <Button className="rounded-xl px-4">Book appointment</Button>
          </Link>
        </div>
      </div>
    </Card>
  );
};
export default DoctorCard;

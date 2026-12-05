import { getStoredUser } from "../utils/auth";
import PatientLayout from "./PatientLayout";
import PublicLayout from "./Layouts";

const PatientAwareDoctorLayout = () =>
  getStoredUser()?.role === "patient" ? <PatientLayout /> : <PublicLayout />;

export default PatientAwareDoctorLayout;

import { Routes, Route, useParams, Link } from 'react-router-dom';
import CmsPage from '../components/Sections/CmsPage';
import Home from '../pages/Home/Home';
import About from '../pages/About/About';
import ManagementTeam from '../pages/About/ManagementTeam';
import LegalDocuments from '../pages/About/LegalDocuments';
import Programs from '../pages/Programs/Programs';
import GalleryPage from '../pages/Gallery/GalleryPage';
import Donate from '../pages/Donate/Donate';
import Volunteer from '../pages/Volunteer/Volunteer';
import Contact from '../pages/Contact/Contact';
import Medical from '../pages/Programs/Medical';
import Education from '../pages/Programs/Education';
import HungerDrive from '../pages/Programs/HungerDrive';
import JalProject from '../pages/Programs/JalProject';
import WomenEmpowerment from '../pages/Programs/WomenEmpowerment';
import Orphanage from '../pages/Programs/Orphanage';
import OldAgeHome from '../pages/Programs/OldAgeHome';
import PashuPremi from '../pages/Programs/PashuPremi';
import MedicalSupport from '../pages/Appeals/AppealsMedical';
import ContactUs from '../pages/Contact/Contact'
import AdminApp from '../admin/AdminApp';
// import Appealsfoodgrains from '../pages/Appeals/Appealsfoodgrains';
// import Appealseducation from '../pages/Appeals/Appealseducation';

function ProgramNotFound() {
  return (
    <main className="education-page">
      <div className="section-container" style={{ padding: '140px 20px', textAlign: 'center' }}>
        <h1>Program not found</h1>
        <p style={{ margin: '12px 0 24px' }}>This program is not available yet.</p>
        <Link to="/programs" className="btn-primary-glass">
          View all programs
        </Link>
      </div>
    </main>
  );
}

function ProgramLoading() {
  return (
    <main className="education-page">
      <div className="section-container" style={{ padding: '140px 20px', textAlign: 'center' }}>
        <p>Loading program…</p>
      </div>
    </main>
  );
}

function DynamicProgram() {
  const { slug } = useParams();
  return (
    <CmsPage
      route={`/programs/${slug}`}
      className="education-page"
      fallback={ProgramNotFound}
      loadingFallback={<ProgramLoading />}
    />
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/about/management-team" element={<ManagementTeam />} />
      <Route path="/about/legal-documents" element={<LegalDocuments />} />
      <Route path="/ContactUs" element={<ContactUs />} />
      <Route path="/donate" element={<Donate />} />

      <Route path="/programs" element={<Programs />} />
      <Route path="/programs/medical" element={<Medical />} />
      <Route path="/programs/education" element={<Education />} />
      <Route path="/programs/women-empowerment" element={<WomenEmpowerment />} />
      <Route path="/programs/zero-hunger-drive" element={<HungerDrive />} />
      <Route path="/programs/jal-project" element={<JalProject />} />
      <Route path="/programs/orphanage" element={<Orphanage />} />
      <Route path="/programs/old-age-home" element={<OldAgeHome />} />
      <Route path="/programs/pashu-premi" element={<PashuPremi />} />
      <Route path="/programs/:slug" element={<DynamicProgram />} />

      {/* APPEALS */}
      <Route path="/Appeals/Medical" element={<MedicalSupport />} />
      {/* <Route path="/appeals/foodgrains" element={<Appealsfoodgrains />} /> */}
      {/* <Route path="/appeals/education" element={<Appealseducation />} /> */}

      <Route path="/gallery" element={<GalleryPage />} />
      <Route path="/donate" element={<Donate />} />
      <Route path="/volunteer" element={<Volunteer />} />
      <Route path="/contact" element={<Contact />} />

      <Route path="/admin/*" element={<AdminApp />} />
    </Routes>
  );
}

export default AppRoutes;
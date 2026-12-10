import AdminGate from '../../../components/AdminGate';
import FeatureAdmin from '../../../components/admin/FeatureAdmin';

export const metadata = { title: 'Belgilar va kontaktlar | EduSearcher', robots: { index: false, follow: false, nocache: true } };

export default function Page() {
  return <AdminGate><FeatureAdmin /></AdminGate>;
}

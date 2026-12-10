import AdminGate from '../../../components/AdminGate';
import ReviewsAdmin from '../../../components/admin/ReviewsAdmin';

export const metadata = { title: 'Sharhlar | EduSearcher', robots: { index: false, follow: false, nocache: true } };

export default function Page() {
  return <AdminGate><ReviewsAdmin /></AdminGate>;
}

import AdminGate from '../../../components/AdminGate';
import PaymentsAdmin from '../../../components/admin/PaymentsAdmin';

export const metadata = { title: "To'lovlar | EduSearcher", robots: { index: false, follow: false, nocache: true } };

export default function Page() {
  return (
    <AdminGate>
      <div className="wrap page">
        <h1 className="h1s">To'lovlar</h1>
        <p className="muted" style={{ margin: '6px 0 14px' }}>O'quvchilar barcha markazlar uchun EduSearcher'ning yagona rekvizitlariga to'laydi. Siz to'lovni tasdiqlaysiz, keyin markazga o'zingiz o'tkazasiz.</p>
        <PaymentsAdmin />
      </div>
    </AdminGate>
  );
}

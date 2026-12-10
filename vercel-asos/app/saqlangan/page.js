import SavedList from '../../components/SavedList';

export const metadata = {
  title: 'Saqlangan markazlar | EduSearcher',
  description: "Saqlangan o'quv markazlarini bir joyda ko'ring va taqqoslang.",
  robots: { index: false, follow: true }
};

export default function Saqlangan() {
  return (
    <div className="wrap page">
      <h1 className="h1s">Saqlangan markazlar</h1>
      <p className="muted" style={{ margin: '8px 0 18px' }}>Yoqqan markazlarni yurakcha belgisi bilan saqlang va shu yerda yonma-yon taqqoslang. Ro'yxat faqat shu qurilmada saqlanadi.</p>
      <SavedList />
    </div>
  );
}

import AiChat from '../../components/AiChat';

export const metadata = {
  title: "AI maslahatchi (beta): kurs tanlashda yordam | EduSearcher",
  description: "Nimani o'rganmoqchi ekaningizni yozing: AI maslahatchi daraja, byudjet va viloyatingizga mos o'quv markazlarini tanlab beradi va kurs tanlash bo'yicha savollarga javob beradi. Beta versiya.",
  alternates: { canonical: '/ai' }
};

export default function AiPage() {
  return (
    <div className="wrap page">
      <div className="aic-head">
        <h1 className="h1s">AI maslahatchi</h1>
        <span className="beta" aria-label="beta versiya">beta</span>
      </div>
      <p className="muted aic-lead">Maqsadingizni yozing, AI mos kurslarni tanlab beradi: daraja, narx, masofa va reytingni hisobga oladi. Tayyor tavsiya shaklida tanlashni xohlasangiz, <a className="lnk" href="/kurs-tanlash">kurs tanlash sahifasi</a> ham bor.</p>
      <AiChat />
    </div>
  );
}

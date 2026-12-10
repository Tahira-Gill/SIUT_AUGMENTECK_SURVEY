import Link from 'next/link';

export default function Home() {
  return (
    <main className="wrap">
      <header className="hero">
        <div className="brand">SIUT</div>
        <h1>Augmenteck review</h1>
        <p className="sub">Please choose the form for your team</p>
      </header>
      <div className="pair">
        <Link href="/augmenteck" className="card choice">
          <span className="qnum">Q1</span>
          <h2>Augmenteck team</h2>
          <p className="help">Integrations and data migration</p>
          <span className="go-link">Open form →</span>
        </Link>
        <Link href="/siut" className="card choice">
          <span className="qnum">Q2</span>
          <h2>SIUT committees and departments</h2>
          <p className="help">Working with Augmenteck: what is and isn’t working</p>
          <span className="go-link">Open form →</span>
        </Link>
      </div>
      <p className="foot">
        <Link href="/admin" className="dash-link">Results dashboard (sign in) →</Link>
      </p>
    </main>
  );
}

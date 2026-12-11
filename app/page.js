import Link from 'next/link';
import Header from '../components/Header';

export default function Home() {
  return (
    <main className="wrap">
      <Header title="SIUT HIMS Project: Feedback Forms" />
      <div className="pair">
        <Link href="/siut" className="choice">
          <h2>SIUT committee feedback survey</h2>
          <p className="help">For SIUT committees and departments</p>
          <span className="go-link">Open form →</span>
        </Link>
        <Link href="/augmenteck" className="choice">
          <h2>Integrations and data migration</h2>
          <p className="help">For the Augmenteck team</p>
          <span className="go-link">Open form →</span>
        </Link>
      </div>
    </main>
  );
}

'use client';

import { useEffect, useState } from 'react';

// SIUT logo: upload the logo file to GitHub as  public/siut-logo.png
// Until then, the header simply shows the text without a logo.
const LOGO = '/siut-logo.png';

export default function Header({ title, sub }) {
  const [logo, setLogo] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setLogo(true);
    img.src = LOGO;
  }, []);
  return (
    <header className="top">
      {logo && <img src={LOGO} alt="SIUT" />}
      <div>
        <div className="org">Sindh Institute of Urology and Transplantation</div>
        <h1>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
    </header>
  );
}

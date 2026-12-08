import Image from "next/image";

export default function Loading() {
  return (
    <main className="loading-screen" role="status" aria-label="Loading Nexaluxe Homes">
      <div className="loader-mark">
        <Image
          className="loader-logo"
          src="/nexaluxe-homes-logo-circle.png"
          alt="Nexaluxe Homes"
          width={84}
          height={84}
          priority
        />
        <span className="loader-ring" aria-hidden="true" />
        <span className="loader-orbit" aria-hidden="true" />
      </div>
    </main>
  );
}

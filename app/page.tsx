import { auth } from "@/auth";
import { createInitialHotelState, type HotelState } from "@/lib/hotel-state";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import ScrollReveal from "./landing/ScrollReveal";

type RoomType = HotelState["rooms"][number]["t"];

const initialRooms = createInitialHotelState().rooms;

function getStartingPrice(type: RoomType) {
  const room = initialRooms.find((item) => item.t === type);
  if (!room) throw new Error(`Missing default room price for ${type}.`);
  return room.p;
}

const roomOptions: {
  type: RoomType;
  image: string;
  alt: string;
  description: string;
}[] = [
  {
    type: "Standard",
    image: "/hotel-assets/room-standard.webp",
    alt: "Kamar Standard dengan tempat tidur dan nuansa kayu hangat",
    description: "Pilihan praktis dengan suasana nyaman untuk beristirahat.",
  },
  {
    type: "Deluxe",
    image: "/hotel-assets/room-deluxe.webp",
    alt: "Interior kamar Deluxe dengan tempat tidur luas dan cahaya alami",
    description: "Ruang yang terasa lapang untuk jeda yang lebih santai.",
  },
  {
    type: "Suite",
    image: "/hotel-assets/room-suite.webp",
    alt: "Kamar Suite dengan area duduk dan tempat tidur",
    description: "Area istirahat dan duduk dalam satu ruang yang hangat.",
  },
  {
    type: "Villa",
    image: "/hotel-assets/hotel-hero.webp",
    alt: "Kamar dengan suasana hangat dan pemandangan taman hijau",
    description: "Suasana privat dengan sentuhan alami di sekitar kamar.",
  },
];

const availableServices = [
  { name: "Sarapan", description: "Pilihan sarapan untuk memulai hari." },
  { name: "Makanan & minuman", description: "Hidangan dan minuman tersedia untuk dipesan." },
  { name: "Laundry", description: "Layanan cuci pakaian selama menginap." },
  { name: "Minibar", description: "Pilihan minibar untuk kebutuhan di kamar." },
  { name: "Spa 60 menit", description: "Perawatan relaksasi sesuai kebutuhan." },
  { name: "Antar-jemput", description: "Layanan transportasi hotel." },
  { name: "Extra bed", description: "Tempat tidur tambahan sesuai ketersediaan." },
];

const formatPrice = new Intl.NumberFormat("id-ID");

export default async function HomePage() {
  const session = await auth();
  if (session?.user) redirect("/hotel");

  return (
    <main className="public-landing">
      <header className="landing-header">
        <div className="landing-header-inner">
          <Link aria-label="Huss Huss Huss Hotel" className="landing-brand" href="/">
            <span aria-hidden="true" className="landing-brand-mark">
              H
            </span>
            <span>
              Huss Huss Huss Hotel
              <small>PENGINAPAN &amp; LAYANAN</small>
            </span>
          </Link>
          <nav aria-label="Navigasi landing page" className="landing-nav">
            <Link href="#hotel-about">Tentang Hotel</Link>
            <Link href="#landing-rooms">Pilihan Kamar</Link>
            <Link href="#landing-services">Layanan</Link>
            <Link className="landing-login landing-header-login" href="/login">
              Login
              <svg aria-hidden="true" fill="none" viewBox="0 0 20 20">
                <path
                  d="M4.5 10h11m-4.5-4.5 4.5 4.5-4.5 4.5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.7"
                />
              </svg>
            </Link>
          </nav>
        </div>
      </header>

      <section aria-labelledby="landing-title" className="landing-hero">
        <div className="landing-copy">
          <p className="landing-eyebrow">
            <span aria-hidden="true" />
            TEMPAT UNTUK BERISTIRAHAT
          </p>
          <h1 id="landing-title">
            Singgah dengan
            <br />
            suasana <em>hangat.</em>
          </h1>
          <p className="landing-description">
            Temukan kamar yang nyaman, sentuhan kayu yang hangat, dan layanan hotel sesuai
            kebutuhan selama menginap.
          </p>
          <Link className="landing-explore" href="#landing-rooms">
            Lihat pilihan kamar
            <svg aria-hidden="true" fill="none" viewBox="0 0 20 20">
              <path
                d="M4.5 10h11m-4.5-4.5 4.5 4.5-4.5 4.5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
            </svg>
          </Link>
          <ul aria-label="Fitur operasional" className="landing-features">
            <li>Kamar</li>
            <li>Tamu</li>
            <li>Operasional</li>
          </ul>
        </div>

        <div aria-label="Interior kamar hotel" className="landing-photo" role="img" />
        <span aria-hidden="true" className="landing-orbit" />
      </section>

      <section aria-labelledby="hotel-about-title" className="landing-about" id="hotel-about">
        <div className="landing-section-inner landing-about-grid">
          <ScrollReveal className="landing-about-photo">
            <Image
              alt="Kamar Suite dengan area duduk dan tempat tidur"
              fill
              sizes="(max-width: 760px) 100vw, 48vw"
              src="/hotel-assets/room-suite.webp"
            />
            <span className="landing-about-caption">Ruang nyaman, suasana yang hangat.</span>
          </ScrollReveal>
          <ScrollReveal className="landing-about-copy">
            <p className="landing-section-eyebrow">TENTANG HOTEL</p>
            <h2 id="hotel-about-title">
              Detail yang menenangkan, dari <em>pertama datang.</em>
            </h2>
            <p>
              Nuansa kayu, pencahayaan hangat, dan pemandangan hijau pada sebagian kamar membangun
              suasana yang nyaman untuk beristirahat.
            </p>
            <p>
              Pilih tipe kamar yang sesuai, lalu lengkapi masa menginap dengan layanan hotel yang
              tersedia sesuai kebutuhan.
            </p>
            <ul className="landing-about-points">
              <li>Empat pilihan tipe kamar</li>
              <li>Menu makanan dan minuman</li>
              <li>Layanan tambahan sesuai kebutuhan</li>
            </ul>
          </ScrollReveal>
        </div>
      </section>

      <section
        aria-labelledby="landing-rooms-title"
        className="landing-rooms-section"
        id="landing-rooms"
      >
        <div className="landing-section-inner">
          <ScrollReveal className="landing-section-heading">
            <p className="landing-section-eyebrow">PILIHAN KAMAR</p>
            <h2 id="landing-rooms-title">
              Temukan ruang untuk <em>beristirahat.</em>
            </h2>
            <p>
              Pilih dari kamar Standard hingga Villa. Harga kamar dihitung per malam.
            </p>
          </ScrollReveal>

          <div className="landing-room-grid">
            {roomOptions.map((room) => (
              <ScrollReveal className="landing-room-reveal" key={room.type}>
                <article className="landing-room-card">
                  <div className="landing-room-image">
                    <Image
                      alt={room.alt}
                      fill
                      sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 25vw"
                      src={room.image}
                    />
                    <span>{room.type}</span>
                  </div>
                  <div className="landing-room-details">
                    <h3>{room.type}</h3>
                    <p>{room.description}</p>
                    <div className="landing-room-rate">
                      <small>Mulai dari</small>
                      <strong>Rp{formatPrice.format(getStartingPrice(room.type))}</strong>
                      <span>/ malam</span>
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            ))}
          </div>
          <p className="landing-price-note">
            Harga kamar berdasarkan tarif awal yang berlaku di sistem hotel.
          </p>
        </div>
      </section>

      <section
        aria-labelledby="landing-services-title"
        className="landing-services-section"
        id="landing-services"
      >
        <div className="landing-section-inner landing-services-layout">
          <ScrollReveal className="landing-services-copy">
            <p className="landing-section-eyebrow">SELAMA MENGINAP</p>
            <h2 id="landing-services-title">
              Hal-hal kecil yang membuat waktu <em>lebih nyaman.</em>
            </h2>
            <p>
              Layanan berikut dapat dipesan sesuai kebutuhan. Biayanya terpisah dari harga kamar
              dan mengikuti daftar layanan hotel.
            </p>
          </ScrollReveal>
          <div className="landing-service-grid">
            {availableServices.map((service, index) => (
              <ScrollReveal className="landing-service-reveal" key={service.name}>
                <article className="landing-service-card">
                  <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <h3>{service.name}</h3>
                  <p>{service.description}</p>
                </article>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <span>Huss Huss Huss Hotel</span>
        <small>Tarif kamar per malam · Layanan tambahan dikenakan biaya terpisah.</small>
      </footer>
    </main>
  );
}

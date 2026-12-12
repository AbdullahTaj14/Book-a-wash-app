import Link from "next/link";
import { Bubbles } from "@/app/components/motion";
import { getServices } from "@/lib/data";
import { FIRST_HOUR, LAST_HOUR, formatHour, formatPrice } from "@/lib/slots";

export default async function Home() {
  const services = await getServices();

  return (
    <>
      <section className="relative isolate overflow-hidden rounded-2xl bg-water px-6 py-12 text-white sm:px-12 sm:py-20">
        <Bubbles />
        <h1 className="max-w-2xl text-4xl leading-[1.05] sm:text-6xl">
          We wash your car where it&rsquo;s parked.
        </h1>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/90">
          Choose a day and an hour. We come to your door, every day from{" "}
          {formatHour(FIRST_HOUR)}, with the last wash starting at{" "}
          {formatHour(LAST_HOUR)}.
        </p>
        <Link href="/book" className="btn btn-primary mt-8 focus-visible:outline-white">
          Book a wash
        </Link>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl sm:text-3xl">Washes and prices</h2>
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {services.map((service) => (
            <li
              key={service.id}
              className="flex items-baseline justify-between gap-6 py-5"
            >
              <div>
                <p className="text-lg font-semibold">{service.name}</p>
                <p className="mt-1 text-muted">{service.description}</p>
              </div>
              <p className="font-display text-xl font-bold tabular-nums">
                {formatPrice(service.price_inr)}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-muted">
          Pay after the wash. You can cancel any time before your slot starts.
        </p>
      </section>
    </>
  );
}

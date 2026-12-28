import Link from "next/link";

export default function BackLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label="Back"
      className="-my-2 -ml-2.5 flex size-10 items-center justify-center rounded-full hover:bg-gray"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5 fill-none stroke-current stroke-2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M19 12H5m7-7-7 7 7 7" />
      </svg>
    </Link>
  );
}

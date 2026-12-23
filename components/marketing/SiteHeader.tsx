import Link from "next/link";
import { Brand } from "@/components/Brand";
import { PRODUCT_LINKS } from "./links";

export function SiteHeader() {
  return (
    <header className="site-header pad">
      <Brand />
      <nav className="site-nav" aria-label="Main">
        {PRODUCT_LINKS.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
      <Link className="site-signin" href="/login">
        Sign in
      </Link>
    </header>
  );
}

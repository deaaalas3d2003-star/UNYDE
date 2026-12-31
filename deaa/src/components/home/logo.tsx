import { DeaaMark } from "../deaa-mark";

/** The flat white "deaa" logo on the home page and in the 404 page. Decoration only. */
export function Logo() {
  return (
    <div className="logo3d" aria-hidden="true">
      <DeaaMark className="logo3d__flat" />
    </div>
  );
}

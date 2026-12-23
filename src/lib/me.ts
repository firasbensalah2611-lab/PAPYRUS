import "server-only";
import { getStudent } from "./auth";
/** Contact details offered as defaults at checkout. */
export async function getMe() {
  const s = await getStudent();
  return s ? { name: s.full_name, phone: s.phone, email: s.email, whatsapp: s.whatsapp_consent, student: true } : null;
}

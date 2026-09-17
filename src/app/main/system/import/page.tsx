/**
 * The legacy Import Center page now redirects to the main admin system,
 * which has a fully functional Documents panel connected to Firebase.
 *
 * The old page had:
 *   1. Simulated processing with setTimeout (fake)
 *   2. Hardcoded mock routine data published to Firebase
 *   3. No real parser call
 *
 * All actual import functionality now lives in /main/system (Documents tab).
 */
import { redirect } from 'next/navigation';

export default function ImportCenterRedirect() {
  redirect('/main/system/documents');
}

import { redirect } from 'next/navigation';

// The integrations and data migration form has been removed.
// Anyone with the old link is sent to the survey.
export default function Removed() {
  redirect('/');
}

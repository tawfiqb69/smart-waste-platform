import LegalPage from "@/components/legal-page";

export const metadata = {
  title: "Privacy Policy | EcoCollect",
};

const SECTIONS = [
  {
    title: "Information we collect",
    text: "Your name, email, phone number, pickup address, uploaded images and collection history.",
  },
  {
    title: "How we use it",
    text: "To manage your account, collect your waste, process payments and send you updates.",
  },
  {
    title: "Third-party services",
    text: "We use outside providers for sign-in, image hosting, payments and the AI assistant. Information needed for each service is shared with its provider.",
  },
  {
    title: "Contact",
    text: "For questions about your data, email support@ecocollect.com.",
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" sections={SECTIONS} />;
}
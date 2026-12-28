import LegalPage from "@/components/legal-page";

export const metadata = {
  title: "Terms and Conditions | EcoCollect",
};

const SECTIONS = [
  {
    title: "Your account",
    text: "Give correct information and keep your password private.",
  },
  {
    title: "Pickup requests",
    text: "Requests need approval. You can cancel one before the waste is collected.",
  },
  {
    title: "Fees and payment",
    text: "The estimate is based on your weights. The final fee uses the actual collected weight and the price saved with your request, and is paid after collection.",
  },
  {
    title: "Acceptable waste",
    text: "Only give waste that matches the listed categories. A request may be rejected.",
  },
];

export default function TermsPage() {
  return <LegalPage title="Terms and Conditions" sections={SECTIONS} />;
}
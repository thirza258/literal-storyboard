import SEO from "../../components/SEO";
import CampaignWizard from "./CampaignWizard";

export default function NewCampaignPage() {
  return (
    <div>
      <SEO
        title="New Campaign — Literal Storyboard"
        description="Create a persistent fantasy RPG campaign: choose a template, generate a seeded world, build a character, and recruit a companion."
      />
      <CampaignWizard />
    </div>
  );
}
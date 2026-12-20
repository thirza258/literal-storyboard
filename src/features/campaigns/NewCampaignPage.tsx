import { useTranslation } from "react-i18next";
import SEO from "../../components/SEO";
import CampaignWizard from "./CampaignWizard";

export default function NewCampaignPage() {
  const { t } = useTranslation();
  return (
    <div>
      <SEO
        title={t("pagesMeta.new.title")}
        description={t("pagesMeta.new.description")}
      />
      <CampaignWizard />
    </div>
  );
}
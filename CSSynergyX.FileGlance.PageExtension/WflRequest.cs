using System;
using System.Web.UI;
using System.Web.UI.HtmlControls;

namespace CSSynergyX.FileGlance.PageExtension
{
    public class WflRequest : Exact.Web.UI.Page.ApplicationExtensionBase
    {
        public override void AfterInit()
        {
            base.AfterInit();
            Exact.Web.UI.Page.Form frmMain = (Exact.Web.UI.Page.Form)page.FindControl("frmMain");

            if (frmMain != null)
            {
                InitFileGlance(frmMain);

            }
        }

        private void InitFileGlance(Exact.Web.UI.Page.Form frmMain)
        {
            // The script finds the attachment tables itself: the standard one and the free attachment fields.
            const string initScript = "window.CSFileGlance && window.CSFileGlance.addAllViewButtons && window.CSFileGlance.addAllViewButtons();";

            // The version in the address makes browsers fetch the new script after an update.
            string scriptPath = "docs/CSSynergyX.FileGlance.js?v=" + typeof(WflRequest).Assembly.GetName().Version;

            var webPage = page as System.Web.UI.Page;
            var cs = webPage?.ClientScript;
            string scriptUrl = webPage != null
                ? webPage.ResolveUrl("~/" + scriptPath)
                : "/" + scriptPath;

            if (cs != null)
            {
                const string key = "CS_FileGlance_Attachments_ViewButtons";

                if (!cs.IsClientScriptIncludeRegistered(key))
                {
                    cs.RegisterClientScriptInclude(key, scriptUrl);
                }

                const string initKey = key + "_Init";
                if (!cs.IsStartupScriptRegistered(typeof(WflRequest), initKey))
                {
                    cs.RegisterStartupScript(typeof(WflRequest), initKey, initScript, true);
                }
            }
            else
            {
                // Fallback: add <script src> then inline initializer
                var include = new HtmlGenericControl("script");
                include.Attributes["type"] = "text/javascript";
                include.Attributes["src"] = scriptUrl;
                frmMain.Controls.Add(include);

                var script = new HtmlGenericControl("script");
                script.Attributes["type"] = "text/javascript";
                script.InnerHtml = initScript;
                frmMain.Controls.Add(script);
            }
        }
    }
}

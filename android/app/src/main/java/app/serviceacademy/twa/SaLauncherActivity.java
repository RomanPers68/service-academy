package app.serviceacademy.twa;

import java.util.Arrays;
import java.util.List;

import androidx.browser.customtabs.CustomTabsClient;

import com.google.androidbrowserhelper.trusted.LauncherActivity;
import com.google.androidbrowserhelper.trusted.SessionStore;
import com.google.androidbrowserhelper.trusted.SharedPreferencesTokenStore;
import com.google.androidbrowserhelper.trusted.TwaLauncher;

/**
 * v244 (Доп. 570): приложение открывается в Chrome, если он есть на телефоне, даже когда браузер по умолчанию другой.
 * Владелец (04.12, снимок с Samsung): «на андроиде после установки APK, что-то сломалось». На Samsung браузер по
 * умолчанию — Samsung Internet, и его тёмный режим перекрашивает и тёмные сайты: золото становится оранжевым, светлые
 * значки и логотип темнеют. Отключить это со стороны сайта нельзя, а Chrome сайт не перекрашивает.
 * Chrome нет или он выключен — как раньше: браузер выбирает android-browser-helper.
 */
public class SaLauncherActivity extends LauncherActivity {
    private static final List<String> CHROME = Arrays.asList(
            "com.android.chrome", "com.chrome.beta", "com.chrome.dev", "com.chrome.canary");

    @Override
    protected TwaLauncher createTwaLauncher() {
        String chrome = CustomTabsClient.getPackageName(this, CHROME, true);
        if (chrome == null) return super.createTwaLauncher();
        return new TwaLauncher(this, chrome, SessionStore.makeSessionId(getTaskId()),
                new SharedPreferencesTokenStore(this));
    }
}

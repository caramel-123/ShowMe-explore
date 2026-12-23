# Steps only you can do

When this is done, people can download ShowMe from a link you share and open it normally. It will **not** appear in the App Store. That is a separate route, and today's ShowMe cannot use it because it reads other apps' buttons.

Notarization is an automatic malware check by Apple, not App Review. Apple can still refuse a file.

Never paste a password or key into a chat or into a project file.

## 1. Join the Apple Developer Program

1. Turn on two-factor authentication for your Apple Account.
2. Enroll at <https://developer.apple.com/programs/enroll/>. It costs 99 USD a year (or local price). Use your legal name. You must be an adult in your region, or have a parent or guardian enroll.
3. Wait until Apple confirms your membership.

Your legal name becomes part of the signature, so people can see it.

## 2. Create the certificate (no Xcode needed)

1. Press Command and Space, type **Keychain Access**, and open it.
2. In the menu bar choose **Keychain Access > Certificate Assistant > Request a Certificate from a Certificate Authority**.
3. Type your email and a name such as "ShowMe key". Leave **CA Email Address** empty. Choose **Saved to disk**, then **Continue**.
4. Go to <https://developer.apple.com/account/resources/certificates/list> and click **+**.
5. Choose **Developer ID**, then **Developer ID Application** (not Installer).
6. If asked for the intermediary, choose **G2 Sub-CA**. The older one stops working on 1 February 2027.
7. Upload the file from step 3, download the certificate, and double-click it.
8. Check it in Terminal:

       security find-identity -v

   You should see one line with "Developer ID Application" and your name. If it is missing, install **Developer ID - G2** from <https://www.apple.com/certificateauthority/> and check again.

Keep a backup: in Keychain Access, under My Certificates, right-click the certificate and choose Export. Store the file and its password somewhere safe, outside this project.

## 3. Save your notarization login

1. At <https://account.apple.com> open **Sign-In and Security > App-Specific Passwords** and create one called "ShowMe notary".
2. Find your 10-character Team ID at <https://developer.apple.com/account> under Membership details.
3. In your own Terminal, run this with your email and Team ID filled in:

       xcrun notarytool store-credentials "showme-notary" --apple-id "YOUR-APPLE-EMAIL" --team-id "YOURTEAMID"

4. Paste the app-specific password when asked. Nothing shows while you paste. It is saved in your Mac's keychain, not in this project.

## 4. Before the release

1. Decide about the critical and high items in `REPORT.md`.
2. Fill in `PRIVACY.md` and put it on a web page.
3. Free at least 2.5 GB of disk space.
4. Check that everything is ready. This uploads nothing:

       cd ~/Desktop/ShowMe-explore
       APPLE_KEYCHAIN_PROFILE=showme-notary npm run release:check

## 5. Make the release

    cd ~/Desktop/ShowMe-explore
    APPLE_KEYCHAIN_PROFILE=showme-notary npm run release

It shows the name and version and asks you to type **yes** before it uploads to Apple. Apple usually answers within minutes, but a first submission can take much longer. Leave the window open.

When it says **Done**, the file to share is `ShowMe-builds/release/ShowMe-0.2.0-arm64.dmg` in your home folder. If it says **RELEASE STOPPED**, or the name contains `UNNOTARIZED`, do not share it.

## 6. Test before you share

1. Send the DMG to a Mac that has never had ShowMe, with an Apple chip and macOS 13.5 or later.
2. Open it, allow the permissions, and try Wi-Fi, brightness, sound volume, talking, and Scam Alert.
3. Then upload the DMG and your privacy policy to your website. Nothing in this project publishes it for you.

On your own Mac, the old ShowMe in Applications has a different signature. After replacing it, remove ShowMe from Accessibility and Screen Recording with the minus button, then add it again.

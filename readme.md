# BBX Counter - Beyblade X Analyser

BBX Counter records Beyblade X battles and calculates setup statistics.
The application uses React and TypeScript.
Capacitor packages the application for Android smartphones.

## Terms

- **Setup**: A combination of a blade, a ratchet and a bit.
- **Battle record**: The two setups, your result and the finish type for one battle.
- **Decisive battle**: A battle with a win or a loss, not a draw.
- **Win rate**: The number of wins divided by the number of decisive battles.
- **Catalogue**: The list of product sets and their included parts.
- **Playstyle**: The attack, defence, stamina or balanced category assigned to a bit.

## Features

- Record your setup and the opponent's setup.
- Select blades by product number, English name or Chinese name.
- Record your result as a win, a loss or a draw.
- Record a spin, over, extreme or burst finish for a decisive battle.
- Edit, delete, search and filter battle records.
- See the win rate for each setup and the results of recent battles.
- See local win rates by playstyle and by blade.
- Adjust the playstyle assigned to each bit.
- Add complete sets from a searchable list.
- Add blades, ratchets or bits bought separately.
- Export a JSON backup and restore data from a backup.

Draws have no finish type.
The application contains no sample battle records or invented performance data.

## Select the application language

The application supports English and **Traditional Chinese (Hong Kong)**.

1. Open **Settings & backups**.
2. Find **Language**.
3. Set **Display language** to **繁體中文（香港）** or **English**.

The application saves this choice on the device.
It uses the saved choice after a restart.
If no choice exists, it checks the device's preferred languages.
Traditional Chinese language settings use the Hong Kong translation.
Unsupported language settings use English.

Menus, forms, messages and dates use the selected language.
Blade labels use English or bilingual Chinese and English.
For example, the English label is `[UX-20] Glory Valkyrie`.
The Chinese label is `[UX-20] 榮耀女武神 (Glory Valkyrie)`.
Saved part names, product numbers and battle records do not change.
Custom names stay as entered.
Existing backups remain compatible.
Backups do not contain the language setting.

The application uses system fonts for Chinese characters.
It does not download a Chinese font.
Android system dialogs and browser validation messages can use the device language.

## Run the web preview

### Requirements

Use Node.js **22.12 or later**.
Node 22 LTS is recommended.

### Procedure

1. Open PowerShell in the project folder.
2. Install the project dependencies.

   ```powershell
   npm ci
   ```

3. Start the web preview server.

   ```powershell
   npm run dev
   ```

4. Open the local URL that Vite shows.

The usual URL is `http://127.0.0.1:5173`.
The layout adjusts to the screen size and includes navigation for smartphones.
The web preview requires its server.
It does not provide an offline PWA installation or a service worker.

### Tests and web build

1. Run the tests.

   ```powershell
   npm test
   ```

2. Build the web application.

   ```powershell
   npm run build
   ```

The build command puts the web application in `dist`.
The build includes the fonts.
The Android application can record battles offline without a font download.

## Build and install the Android application

The project includes the generated `android` folder.
The application supports Android 7.0, API 24, and later versions.
It targets API 36.
The Android layout keeps controls clear of the status bar, navigation bar and display cutouts.

### Requirements

- Android Studio with support for Android Gradle Plugin 8.13.
- Android SDK Platform 36 and the related build tools.
- **JDK 21**.
- Node.js 22.12 or later.

### Install on a phone or emulator

1. Select JDK 21 as the Gradle JDK in Android Studio.

   For command-line builds, set `JAVA_HOME` to the JDK 21 installation folder.

2. Open PowerShell in the project folder.
3. Install the project dependencies.

   ```powershell
   npm ci
   ```

4. Build the web application and update the Android project.

   ```powershell
   npm run android:sync
   ```

5. Open the Android project in Android Studio.

   ```powershell
   npm run android:open
   ```

6. Wait for Android Studio to complete Gradle sync.
7. If you use a physical phone, enable USB debugging on the phone.
8. Select the connected phone or an emulator.
9. Click **Run**.

After a change to the web application or Capacitor configuration, run `npm run android:sync` again.
The `local.properties` file contains the SDK path for your computer.
Do not share this file.

### Create a debug APK

1. Open PowerShell in the project folder.
2. Build the web application and update the Android project.

   ```powershell
   npm run android:sync
   ```

3. Change to the Android project folder.

   ```powershell
   Set-Location android
   ```

4. Build the debug APK.

   ```powershell
   .\gradlew.bat assembleDebug
   ```

The build puts the APK in `android\app\build\outputs\apk\debug\app-debug.apk`.
For a release APK, you must supply your own signing key.
The project contains no signing secrets.

## Setup statistics

### Battle records and setup names

Each record represents **one battle**, not a match with multiple battle points.
The application identifies a setup by all three parts.
It ignores letter case and extra spaces in part names.
A different part creates a different setup.
Blade source product numbers do not split setup statistics.
Statistics show the recorded source numbers together.
An old record without a source number remains valid.
The application does not guess a source number for an old record.

The application does not combine regional names automatically.
For example, it treats Dran Sword and Sword Dran as different blade names.
Use the same part names for all related records.

### Win rate and setup comparison

The win-rate formula is:

```text
win rate = wins / (wins + losses)
```

The application shows draws separately.
Draws do not change the win rate.
A setup with only draws has no win rate.

The top setup must have at least 5 decisive battles.
The application compares eligible setups by win rate first.
For equal win rates, it selects the setup with more decisive battles.

### Performance summary

Open **Performance** to compare win rates by playstyle and by blade.
The application calculates each summary from the battle records stored on the device.

The playstyle for each battle comes from its selected bit.
The application uses a built-in bit classification by default, based on the [Beyblade X Wiki bit categories](https://beybladexwiki.com/en/bits).
You can change a classification in **Bit playstyle mapping**.
The application saves those choices on the device and includes them in backups.
Unknown bits are unclassified until you assign a playstyle.
Unclassified battles are excluded from the playstyle summary and counted separately.

Both summaries use **wins / (wins + losses)**.
Draws appear in the sample counts but do not change the win rate.
A group with no decisive battles has no win rate.
The Hells Nether Normal Mode, Low Mode and mode-unspecified records are grouped as **Hells Nether** in the blade summary.
Other blade names are grouped as recorded; regional aliases are not merged.

## Blade catalogue

The blade picker covers Takara Tomy BX, UX and CX retail releases through **7 December 2026**.
It contains **99 selectable blade names** and **182 blade/product options**.
These options cover 79 numbered releases and nine BX-00 remake releases.
Deck sets, loose blades and random-booster outcomes are included.
Accessories, future releases, event prizes and limited-only products are excluded.
Hasbro-only packages and collaborations are outside this catalogue.

Each option identifies a blade and its source product number.
One blade can appear under more than one product number.
Each random-booster outcome has its own option when the outcomes differ by more than colour.
For example, `[BX-14-01] Shark Edge` and `[BX-14-02] Shark Edge` are separate options.
These options show only the blade name and outcome number.
They do not fill in the ratchet or bit.
If all outcomes differ only by colour, the picker shows one option with the box number.
Examples are UX-16, CX-18 and CX-19.
Different CX assemblies and Version 2.0 blades have separate names.
Selecting a random-booster option does **not** mean that the box contains all listed blades.
Selecting any blade does **not** mark it as owned.

### Record a blade

1. Open **Record battle**.
2. Search by product number, English name or Chinese name.
3. Select the blade from the results.
4. For a CX blade, check the stock units from top to bottom: Lock Chip, Over Blade, Main / Metal Blade, then Assist Blade. Change the units you used.
5. Enter the ratchet and bit.
6. Repeat these steps for the opponent.
7. Select the result and save the battle.

The full selected label appears below the menu on narrow screens.
To log an unlisted blade, select **Custom / not listed**.
Enter its name and an optional product number.
For an unlisted CX assembly, select **Add CX blade details**.
Enter the lock chip, main blade and assist blade.
For CX Expand, enter the metal core in **Main / Metal Blade** and enter the over blade separately.
Leave the over blade blank for a standard CX blade.
The application groups detailed setups by their units, ratchet and bit, not by the selected stock name or product number.
Older CX battles without unit details stay in separate groups.
To add details to an older battle, edit it, select **Use stock CX details**, and change the units if necessary.

Known ratchet-integrated blades and the Tr/Op bits use the stored ratchet value `Integrated`.
No separate ratchet is required for these parts.
An integrated blade cannot use a ratchet-integrated bit.
Integrated setups support logging and statistics but not automated part suggestions.
UX-21 Hells Nether has two options: **Normal Mode** and **Low Mode**.
Select the mode used for that battle.
The application calculates separate statistics for the two modes.
Old Hells Nether records stay in a separate group until you edit them and select a mode.
The application does not track modes for other blades.

The expanded picker is available to existing users without a data reset.
Existing battles, custom products and ownership settings are not replaced.
Backups preserve selected source numbers and CX blade units.

### Sources and names

Release scope comes from the
[official Takara Tomy lineup](https://beyblade.takaratomy.co.jp/english/beyblade-x/lineup/).
Blade membership was checked against [BeyXBuild product contents](https://beyxbuild.com/products).
CX unit names were checked against the [Custom Line parts list](https://beybladexwiki.com/en/custom) and product breakdowns.
Each built-in option links to its official release page.
UX-10 includes the loose Hells Hammer blade.
CX-20 includes the loose Hells Scythe Version 2.0 blade.
The [UX-10 contents reference](https://kelabgasingbeyblade.my/products/ux-10-customize-set-u)
also lists its fourth blade.

Chinese labels use Hong Kong retail names where verified, including
[Glory Valkyrie](https://www.gtm.hk/products/beyblade-x-ux-20-glory-valkyrie-hk).
Other labels are descriptive Traditional Chinese translations.
They are not a claim of official Hong Kong naming.
The English name remains visible to identify the part.
Canonical identifiers remain in English.
Regional aliases are not automatically merged.

## Collection and recommendation limits

The blade reference list is separate from your personal parts collection.
**My collection starts empty.**
The reference catalogue remains available for logging and suggestions.
Reference products are not marked as owned until you add them.
On upgrade or restore, the application removes untouched, unowned starter entries.
It preserves owned entries, edited entries, custom entries and battle records.
The set IDs refer to **Takara Tomy** products.
Hasbro packages can have different contents.
The catalogue does not confirm compatibility, stock levels or prices.

### Add a set

1. Open **My collection** and select **Add set**.
2. Search by product number, English name or Chinese name.
3. Select a set or the random-booster outcome that you received.
4. Check **Included parts**.
5. Select **Save set**.

The application fills in the blades, ratchets, bits and source links.
For known CX blades, it also fills in the stock blade units.
Fixed deck sets add all included setups together.
Loose blades and bits are also added.
For example, CX-20 adds three setups, the Hells Scythe Version 2.0 blade and three extra bits.
A random-booster selection adds only that outcome, not the whole assortment.
Colour-only assortments have one choice.
Launchers and stadiums are not tracked as collection parts.

Each included setup appears as a collection entry.
In Traditional Chinese (Hong Kong), stock setup titles show both Chinese and English blade names.
Custom names and saved part codes do not change.
Loose parts appear as individual entries.
Hells Nether is one physical collection item.
Choose Normal Mode or Low Mode separately when you record a battle.
The application tracks ownership, not quantities or colours.
Adding a set again restores missing entries but does not duplicate existing entries.
Select **Custom / not listed** if you need to enter an unlisted setup manually.
Verify custom contents and supply an official source URL where possible.

### Save a custom CX setup

1. On a CX collection entry, select **Customize CX blade**.
2. Enter a name and change the units.
3. Select **Save custom CX setup**.

This saves a new setup without changing the original set.
When you log a battle, select the base blade, then select **Load a saved CX setup**.

### Add an individual part

1. Select **Add part**.
2. Choose **blade**, **ratchet**, **bit** or one of the four CX unit types.
3. Search for and select the part.
4. For an unlisted part, select **Custom / not listed** and enter its name.
5. Select **Save part**.

This adds only the selected part.
It does not invent a complete setup or assume that you own its original set.
Individual parts are saved on the device and included in backups.
Old backups without individual parts remain valid.
Use **Remove from collection** to remove an entry without deleting battle records.
Resetting local data clears both the collection and battle records.

## Local storage and backups

### Storage

Capacitor Preferences stores the journal and its data format version on Android.
The browser version uses local storage.
The application checks each write before it saves the data.
It completes the write before it shows a successful save.

The application does not automatically replace saved data that it cannot read.
If saved data is invalid, restore a valid backup or select the reset function.

Android system backup is disabled.
The operating system does not automatically upload the records through that backup function.
The application has no user account and does not synchronise data between devices.

### Export a backup

**CAUTION:** Export a backup before you uninstall the application or clear its storage.

1. Open **Settings & backups**.
2. Select **Export backup**.
3. On Android, use the share sheet to save or send the JSON file.

In a browser, the export function downloads the JSON file.
Backups are not encrypted.
Keep backup files private.

### Restore a backup

**CAUTION:** A restore replaces all local records.
Export the current data before you restore a different backup.

1. Open **Settings & backups**.
2. Select **Restore backup**.
3. Select a JSON backup file of **10 MB or less**.
4. Check the confirmation message.
5. Confirm the restore.

The application checks the complete backup file before it requests confirmation.
It replaces the local records only after confirmation.

## Development notes

Tests check setup grouping, draws, finish point calculations, playstyle summaries and saved bit classifications.
They also check invalid backups and storage failures.

The Capacitor CLI declares a dependency on `tar` 7.x.
Published security advisories apply to that version range.
The project overrides this dependency with a patched 8.x version.
Android template extraction and Capacitor sync passed with this override.

When the CLI uses a patched dependency, remove the override.

The web build, tests, Android project generation and Capacitor sync do not require an Android SDK.
APK compilation requires the Android build tools and JDK specified above.
To run the application, use a supported Android phone or emulator.


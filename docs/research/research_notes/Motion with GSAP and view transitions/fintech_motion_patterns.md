# Fintech motion patterns: where motion builds trust and where it manipulates (as of November 2026)

Scope: motion and animation in finance/fintech apps, gamification controversy and regulation, UX evidence on trust vs manipulation, animated numbers, and restrained delight. For Petawang (neutral, education-only Malaysian personal-finance web app; current rule "no celebration effects").

Research note on method: about 30 searches/fetches. Primary sources read directly: CNBC (Robinhood confetti removal), Monzo design blog, NN/g (two articles), FCA research note PDF (full text extracted), W3C WCAG Understanding 2.3.3, Proskauer (SEC withdrawal list). Other items come from search-result summaries of press/legal sources and are marked where they were not read in full. Several app-specific claims could not be documented and are listed under Gaps rather than filled in from memory.

## 1. Patterns used by named apps (number transitions, charts, success states, loading, micro-interactions, haptics, illustration, empty states)

### Takeaway
Public, citable documentation of fintech in-app motion is thin. Most of what exists is company blog posts (Monzo, Robinhood engineering, Nubank) and agency/freelancer case studies. Rolling-digit balances (Robinhood's open-source Ticker), a card "freeze" frost animation and a confetti moment (Monzo), illustration motion built in Lottie/Rive (Monzo, Nubank), and reduced-motion toggles (Monzo) are documented. Nearly all of it is native mobile. No Malaysian or SEA app motion documentation was found.

### Cited Findings

**Robinhood (native Android/iOS)**
- Robinhood open-sourced **Ticker**, an Android view that "animates text changes like an odometer" (rolling digits). You pass a character list that sets the order each digit scrolls through, and it wraps around when that is faster. Current version 2.0.4, Apache 2.0, about 4.4k GitHub stars per an index. — [GitHub robinhood/ticker](https://www.github.com/robinhood/ticker); [ecosyste.ms](https://awesome.ecosyste.ms/projects/1115543); announced in the Robinhood engineering post [Hello, Ticker (Medium)](https://medium.com/robinhood-engineering/20eaf6e51689) (post not read in full)
- Community ports exist for Kotlin Multiplatform/Compose (RollingNumbers) and SwiftUI (NumberTicker). The rolling-digit pattern is now a commodity component. — [rollingnumbers](https://github.com/delacrixmorgan/rollingnumbers/releases/tag/0.0.1); [NumberTicker](https://www.github.com/uacaps/NumberTicker)
- Robinhood used **the same confetti design** to celebrate customer "firsts": first trade, first steps with cash management, and successful referrals. It removed the confetti on 31 March 2021 and replaced it with "new, dynamic visual experiences" for milestones. CNBC said new imagery appears on a first trade but did not describe it. — [CNBC, 31 Mar 2021](https://www.cnbc.com/2021/03/31/robinhood-gets-rid-of-confetti-feature-amid-scrutiny-over-gamification.html)

**Monzo (native app plus web design system)**
- Vuokko Aro (VP Design), "How we design magic moments at Monzo", 4 Nov 2022. Documented examples: a "playful" drag interaction for Get Paid Early, a **confetti moment**, and a **frost animation** when a customer freezes their card. Designers also work on card colours, card-carrier paper weight and "the sound a transaction makes on your phone". The post does not mention haptics or Easter eggs. — [Monzo blog](https://monzo.com/blog/2022/11/04/how-we-design-magic-moments-at-monzo)
- In the Year in Monzo feature, a Lottie background animation is synchronised with native animations, and the team added a **reduced-motion option**. (Search-summary level; post not read in full.) — [Monzo blog: Building Year in Monzo](https://monzo.com/blog/building-year-in-monzo-as-told-by-engineering)
- Monzo's web design-system post says its tokens cover colour, typography, spacing **and motion**. — [Monzo blog: Reimagining monzo.com](https://monzo.com/blog/reimagining-monzo-com-building-a-modular-high-fidelity-web-design-system-that-scales) (search-summary level)
- Freelance studio ENEE Design made in-app **achievement animations** for Monzo by animating existing illustrations. — [ENEE Design](https://www.enee.design/work/monzo-motion-design)
- A Monzo Motion Designer job ad asks for LottieFiles or Rive to put animations directly into the app. — [Greenhouse](https://job-boards.greenhouse.io/monzo/jobs/6941037)
- A 2019 developer post recreates the Monzo Plus card-selection animation with Android MotionLayout. — [mikescamell.com](https://mikescamell.com/blog/everyday_im_shuffling/)

**Nubank (native)**
- Studio illo built animated in-app elements in **Rive** for seamless integration in the Nubank app. The style aims for a faint 3D look through transparency, layering and minimal design, and comes with guidelines for internal teams. — [illo: Nubank illustration system](https://illo.tv/nubank-illustration-system); [Mindsparkle](https://mindsparklemag.com/designs/nubank-motion-system-by-illo)
- Illustration System 3.0 (Polar and illo, about six months of work) has more than 150 illustrations plus illustration and motion guidelines. — [Polar](https://polar.ltda/en/nubank-illustration-system-3.0)
- Nubank's own brand-system post quotes a motion designer saying motion is used "to help the users understand what they are looking for", not only for aesthetics. It also mentions animated thumbnails that preview content on hover. — [Building Nubank: Nu Brand System](https://building.nu.com/nu-brand-system/) (search-summary level)

**Cash App (native)**
- Motion designer Craig Dehner says he was the sole motion designer during the Cash App 3.0 redesign. He designed transitions, defined timing and curves, and documented how and when to use each pattern. — [craigdehner.com](https://craigdehner.com/cash-app/)
- Cash App has a dedicated 3D motion-design discipline (team lead/creative director 2019–2022). — [LinkedIn profile](https://www.linkedin.com/in/sekani-solomon-2b332254/); [startup.jobs posting](https://startup.jobs/3d-motion-designer-cash-app-square-1613266)
- Most other Cash App motion documentation is marketing or brand work (Pools 3D explainer, Evergreen identity by Buck), not in-app UI. — [Eddie Marin](https://eddiemarin.com/project/cashapp); [Buck](https://buck.co/work/cash-app-visual-identity)

**Revolut (native)**
- No official Revolut design-blog post on in-app motion was found. A UI-animation agency blog (July 2026) argues Revolut uses onboarding, feedback and status animations across app and web. This is opinion from a vendor with a commercial interest. — [Motion the Agency](https://www.motiontheagency.com/blog/how-ui-animation-improves-user-experience)
- Revolut job ads ask for motion designers for marketing and app-store assets. — [Revolut careers](https://www.revolut.com/careers/position/ba99036f-306a-4d82-98bc-8ff73853d41c/)

**Apple Card / Apple Wallet (native)**
- Apple Card art shifts colour by spending category (for example, more yellow for shopping, more green for travel). Weekly Activity summaries are colour-coded by category. These are older press articles. — [CreditCards.com](https://creditcards.com/card-advice/apple-card-colors); [Bustle](https://www.bustle.com/p/why-does-the-apple-card-change-colors-heres-what-each-color-means-18669982)
- The Apple Cash card in Wallet has a "shimmer" effect. It is documented only through a fan rebuild on GitHub (last push April 2022), not by Apple. — [gittrend: Apple-Cash-Animation](https://gittrend.io/repo/jtrivedi/Apple-Cash-Animation)
- WWDC 2026 / iOS 27 brought Wallet upgrades, including a redesigned Apple Pay checkout with swipe-to-switch cards. No source described new motion specifics. — [Cult of Mac](https://www.cultofmac.com/news/ios-27-upgrades-apple-wallet)

**Malaysian/SEA apps**
- The only material found is unofficial student or portfolio case studies of Touch 'n Go and Maybank MAE/M2U, plus a RinggitPlus note on the MAE dashboard refresh (eight Quick Actions). None documents motion. One MAE dashboard portfolio piece mentions a more "vibrant and friendly" palette. — [Zaim Asri, Medium (TNG, unofficial)](https://medium.com/@zaimasri92/improvising-one-of-malaysias-leading-e-wallet-providers-ui-ux-case-studies-part-2-90861eed634a); [RinggitPlus: MAE UI update](https://ringgitplus.com/en/blog/bank-news/maybank-updates-mae-app-user-interface-for-enhanced-mobile-banking-experience.html); [Victor Aldabalde: MAE dashboard](https://victoraldabalde.com/mae-by-maybank2u-dashboard)

**Haptic-like cues on the web**
- iOS Safari has never implemented the Web Vibration API. A known workaround is to programmatically click a label tied to `<input type="checkbox" switch>`, which makes Safari emit the native switch haptic. — [Ionic issue #29942](https://github.com/ionic-team/ionic-framework/issues/29942); [azukiazusa.dev](https://azukiazusa.dev/en/blog/ios-safari-web-haptics)
- Sources disagree on when the switch haptic arrived: a WebKit bug says iOS Safari 18.0, a tools page says Safari 17.4. A polyfill author reports that iOS 18.4 began requiring a user gesture. Treat it as a fragile hack and a progressive enhancement only. — [WebKit Bugzilla 285120](https://bugs.webkit.org/show_bug.cgi?id=285120); [rapidtoolset](https://www.rapidtoolset.com/en/tool/ios-haptics-tester); [ios-vibrator-pro-max](https://github.com/samdenty/ios-vibrator-pro-max)

### Inferences
- Across the documented apps, motion appears in three places: (a) state changes on objects the user owns (card freeze, card selection, balance digits), (b) illustration and brand moments (onboarding, achievements, year-in-review), and (c) milestone celebrations (confetti). Category (c) is the one regulators targeted, and only when it was tied to trading.
- The industry default for illustration motion is Lottie or Rive. This is a native-app norm. A web app like Petawang can get similar results with CSS, SVG, GSAP or View Transitions without those runtimes.
- Rolling digits are common, but a distinctive Robinhood trading-app signature too. For a calm, education-only product that association is a reason to keep digit motion minimal.

### Gaps
- **Wise:** wise.design currently shows only "Inspiration", "Direction" and links out. docs.wise.design redirected to wise.design/404 when fetched (Nov 2026). No official Wise motion guidance could be retrieved. A third-party "OpenDesign" page lists unverified Wise tokens (150ms fast, 200ms base, `cubic-bezier(0.2, 0, 0, 1)`, button `scale(1.05)` on hover). Treat these as **unconfirmed**. — [open-design.ai](https://open-design.ai/plugins/design-system-wise/)
- No citable documentation was found for Starling, Google Pay, GXBank, Boost, Touch 'n Go, MAE or KWSP i-Akaun motion (pull-to-refresh, skeletons, success states). App-store screenshots and video walkthroughs were not reviewed.
- Apple HIG Motion and Material 3 Motion pages render client-side and returned no body text to the fetcher. Their exact wording is not quoted here; check them directly.
- No source documents how any named app handles balance animation during rapid input.

## 2. Design-system guidance on motion (Wise, Monzo, Starling, Apple, Material, accessibility)

### Takeaway
No fintech design system with public, detailed motion rules was found. Monzo's published philosophy is the most useful: predictability first, magic used sparingly ("if everything is a highlight then nothing is"), and deliberate "good friction" for consequential actions. The accessibility baseline is WCAG 2.3.3 plus `prefers-reduced-motion`.

### Cited Findings
- Monzo: "Not every moment should hit a peak of magic"; "if everything is a highlight then nothing is"; "Whatever surprise and magic we want to design, we need a foundation of predictability in place first"; "you don't want to overdo them but you do need them in the dish somewhere." Magic "can just be some creative or thoughtful microcopy in just the right place". — [Monzo, Aro, 4 Nov 2022](https://monzo.com/blog/2022/11/04/how-we-design-magic-moments-at-monzo)
- Monzo's "Good friction" principle deliberately slows consequential flows such as borrowing and large payments so customers make considered choices. Flex: "never being more than one-click away from a purchase breakdown". — [Monzo blog](https://monzo.com/blog/2022/11/04/how-we-design-magic-moments-at-monzo)
- WCAG 2.2 SC 2.3.3 Animation from Interactions (Level AAA): "Motion animation triggered by interaction can be disabled, unless the animation is essential." Vestibular reactions include "dizziness, nausea and headaches". `prefers-reduced-motion` (techniques C39, SCR40) is the recommended way to turn off non-essential animation. Decorative transitions are non-essential. — [W3C Understanding 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
- A bank design system (Nedbank, South Africa) structures motion guidance around duration and easing, aiming for animation that is "visually appealing, accessible, authentic, simple, and consistent". — [Nedbank design system: motion guidelines](https://design.nedbank.co.za/design-system/foundations/motion-guidelines.html) (search-summary level)
- IBM Carbon's motion guidance, as quoted in OpenBMC docs, avoids easing that is unnatural, distracting or purely decorative. — [OpenBMC motion guideline](https://grok.openbmc.org/xref/openbmc/webui-vue/docs/guide/guidelines/motion.md?r=d388a28b) (secondary)

### Inferences
- Monzo's "foundation of predictability first" fits Petawang's calm-friend voice. Motion should first make changes legible, and only rarely, if ever, add flourish.
- "Good friction" is the inverse of urgency. Where Petawang shows consequential information (deductions, projections), motion should slow the moment down slightly, never speed it up.

### Gaps
- Starling design writing on motion: none found.
- Apple HIG and Material 3 motion text: not retrievable via fetch (see section 1 Gaps).
- No public fintech motion-token spec (durations, easings) was confirmed.

## 3. The controversy over gamified celebration effects and regulation (dated timeline, status in 2026)

### Takeaway
Confetti became the symbol of "gamified" investing in 2020–21. Robinhood dropped it in March 2021 and settled with Massachusetts in January 2024 ($7.5M, including ceasing celebratory imagery tied to trading frequency for Massachusetts accounts). The SEC's 2021 inquiry led to a 2023 predictive-data-analytics proposal, which the SEC withdrew on 12 June 2025. As of Nov 2026 no US federal DEP rule exists. The UK FCA addresses the issue through Consumer Duty and research. No Malaysian (BNM/SC) guidance specific to gamification or dark patterns was found. The best experimental evidence suggests that **pure celebration (confetti) has small or no effects on risk**, while notifications, prize mechanics and flashing prices matter more.

### Cited Findings

**Timeline**
- **16 Dec 2020**: Massachusetts Securities Division files an administrative complaint against Robinhood. It alleges "aggressive tactics to attract inexperienced investors" and "use of gamification strategies to manipulate customers". — [CNBC](https://www.cnbc.com/2021/03/31/robinhood-gets-rid-of-confetti-feature-amid-scrutiny-over-gamification.html)
- **18 Feb 2021**: A US congressional hearing criticises the confetti animation for gamifying investing. Gary Gensler, then SEC nominee, raised it at his Senate Banking Committee hearing. — [Investment Executive](https://www.investmentexecutive.com/news/from-the-regulators/digital-confetti-drops-online-tricks-facing-sec-scrutiny/) (search-summary level)
- **31 Mar 2021**: Robinhood removes confetti, calling it a "distraction" from its mission. Head of product Madhu Muthukumar: "We've also heard the criticism and we think that gets distracting." — [CNBC](https://www.cnbc.com/2021/03/31/robinhood-gets-rid-of-confetti-feature-amid-scrutiny-over-gamification.html)
- **27 Aug 2021**: The SEC issues a request for information and public comment on broker-dealer and investment-adviser "digital engagement practices". Examples include "games, streaks and other contests with prizes; points, badges, and leaderboards; notifications; celebrations for trading; visual cues". It was an RFI that imposed no obligations. — [Davis Polk](https://www.davispolk.com/insights/client-update/it-s-all-fun-and-games-sec-requests-information-digital-engagement-practices); [NatLawReview](https://natlawreview.com/article/sec-requests-comment-broker-dealer-and-investment-adviser-digital-engagement)
- **Mar 2022**: Massachusetts Superior Court rules for Robinhood against the state's fiduciary rule. **Aug 2023**: the Massachusetts Supreme Judicial Court reverses that ruling and the fiduciary rule stands. — [WealthManagement.com](https://www.wealthmanagement.com/regulation-compliance/robinhood-pays-75m-settle-massachusetts-gamification-charge) (search-summary level)
- **9 Aug 2023** (Federal Register date per Proskauer; the SEC voted on it in late July 2023): the SEC proposes "Conflicts of Interest Associated with the Use of Predictive Data Analytics by Broker-Dealers and Investment Advisers". — [Proskauer](https://www.proskauer.com/alert/sec-withdraws-fourteen-rule-proposals)
- **18 Jan 2024**: Robinhood consent order with Massachusetts. Terms: a $7.5M administrative fine, an overhaul of digital engagement practices, disclosures on lists, and an independent compliance consultant to review remaining DEPs. The state said Robinhood would cease celebratory imagery tied to trading frequency, push notifications highlighting specific lists, and game-of-chance-like features for Massachusetts accounts. The order does **not** find that the DEPs themselves violated the rules, and Robinhood "rejected the premise that any part of our app, past or present, is 'gamified'". — [Boston Globe, 18 Jan 2024](https://www.bostonglobe.com/2024/01/18/business/robinhood-agrees-pay-75-million-settle-complaints-over-its-sales-practices/); [WealthManagement.com](https://www.wealthmanagement.com/regulation-compliance/robinhood-pays-75m-settle-massachusetts-gamification-charge); [Cointelegraph/Reuters](https://cointelegraph.com/news/robinhood-settles-massachusetts-regulator) (search-summary level; consent order text not read)
- **12 Jun 2025**: The SEC formally withdraws 14 proposals, including the predictive-data-analytics conflicts rule. It says any future action would need a new proposal. — [Proskauer](https://www.proskauer.com/alert/sec-withdraws-fourteen-rule-proposals); [SEC release 33-11377 (PDF)](https://www.sec.gov/files/rules/final/2025/33-11377.pdf)
- **Status, Nov 2026**: No SEC rule on DEPs and no pending proposal was found. One glossary source says the same, but its date could not be verified. — [AdviceOnly glossary](https://adviceonly.com/glossary/digital-engagement-practices)

**UK FCA**
- **21 Nov 2022**: FCA research article "Gaming trading: how trading apps could be engaging consumers for the worse", based on a survey of more than 3,000 users of 4 trading apps. It says gamification can "sometimes play a role in driving poor outcomes" and cautions that the research does not show whether the features themselves cause poor outcomes. — [FCA](https://www.fca.org.uk/publications/research-articles-fca-research/gaming-trading-how-trading-apps-could-be-engaging-consumers-worse); [FCA press release](https://www.fca.org.uk/news/press-releases/fca-keeps-trading-apps-under-review-over-gaming-concerns)
- **20 Jun 2024**: FCA Research Note "Digital engagement practices: a trading apps experiment" by Gathergood, Gilchrist, Hayes, Karapetyan, O'Neill and Stewart, with more than 9,000 participants. It tested four DEPs that "attracted consumer attention, while conveying no additional information": flashing prices (red/green flickers plus arrows), push notifications, a trader leaderboard, and points plus prize draw. — [FCA research note](https://www.fca.org.uk/publications/research-notes/research-note-digital-engagement-practices-trading-apps-experiment); [PDF](https://www.fca.org.uk/publication/research-notes/research-note-digital-engagement-practices-trading-apps-experiment.pdf)
  - Push notifications and points/prize draw increased trades by 11% and 12% (+1.5 and +1.6 trades against a control of 13.6). **Flashing prices and leaderboard did not significantly increase trades.** — same PDF
  - No feature produced a riskier final portfolio. Push notifications and prize draw raised the share of trades in the riskiest assets. The Summary says by 8% and 6%, but the results section says +3.5pp (10%) and +2pp (6%) against a 36% control. The note is internally inconsistent on the push-notification figure. — same PDF
  - **Flashing prices was the only treatment that reduced engagement with key investor information**: a 10% drop, from 12.3 to 11.2 clicks on the information button. — same PDF
  - Subgroups: low financial literacy raised trading more under flashing prices and the leaderboard. Women traded more under notifications and the prize draw. People aged 18–34 increased portfolio risk more under all DEPs except flashing prices. — same PDF
  - The note frames its work "in light of the FCA's Consumer Duty (2022a)". Research notes may not represent the FCA's position. — same PDF

**Malaysia**
- No BNM or SC document specifically on gamification, digital engagement practices or dark patterns was found (searches Nov 2026).
- Closest instruments: BNM's revised **Policy Document on Fair Treatment of Financial Consumers** (27 Mar 2024, replacing the 2019 version), which adds standards for vulnerable consumers, including people who are not digitally savvy. — [Lexology](https://www.lexology.com/library/detail.aspx?g=92b31da7-b7da-4fed-a51a-ce4fa926a490). The SC's updated Guidance Note on Investment Advice covering "finfluencers". — [SC media release](https://www.sc.com.my/resources/media/media-release/sc-issues-guidance-for-finfluencers). The SC's revised Guidelines on Recognized Markets for digital asset exchanges took effect 20 May 2026 (investor protection), with no gamification provisions found. — [SC media release](https://www.sc.com.my/resources/media/media-release/sc-issues-revised-guidelines-on-recognized-markets-for-digital-asset-exchange)

**Academic research**
- Chapkovski, Khapko & Zoican, "Trading Gamification and Investor Behavior", *Management Science* (DOI 10.1287/mnsc.2022.02650). In a randomized online experiment, hedonic gamification (confetti/celebratory messages, achievement badges) increased trading volume by about 5.2% on average. About 70% of the gamified vs non-gamified difference came from self-selection rather than gamification itself. People who prefer hedonic platforms tend to have lower financial literacy and show "noisy" strategies, and their volume rose more (12.5%). Price-trend notifications help investors with accurate beliefs and reinforce mistakes for those with wrong beliefs. — [INFORMS](https://pubsonline.informs.org/doi/epdf/10.1287/mnsc.2022.02650); figures also cited in the [FCA 2024 note PDF](https://www.fca.org.uk/publication/research-notes/research-note-digital-engagement-practices-trading-apps-experiment.pdf). Press coverage stressed higher risk-taking on volatile assets, likely from an earlier working-paper version, and it is unclear whether that held in the final paper. — [Advisor.ca](https://www.advisor.ca/industry-news/industry/study-finds-gamified-apps-push-diy-traders-to-make-riskier-investments/)
- Broihanne (2023, commissioned by France's AMF): symbolic achievement badges shifted allocation toward whichever portfolio they rewarded (risky or safe). **"Hedonic stimuli" such as a burst of confetti or encouragement messages after trades did not influence risk-taking.** — as summarised in the [FCA 2024 note PDF](https://www.fca.org.uk/publication/research-notes/research-note-digital-engagement-practices-trading-apps-experiment.pdf)
- Ontario Securities Commission (2022): points of negligible value (≤ $0.08) raised trading activity by 39%. A top-traded-stocks list raised the likelihood of trading popular stocks by 14% without raising frequency. — as summarised in the FCA 2024 note PDF
- Moss (2022): Robinhood push notifications about ±5% price moves raised trading by 25% right after receipt. — as summarised in the FCA 2024 note PDF

### Inferences
- The evidence separates "celebration" (confetti, congratulatory messages) from "engagement mechanics" (prizes, points, notifications, flashing prices). Celebration alone shows small effects (about 5% volume) or none (risk). Prize and notification mechanics show larger, consistent effects. Flashing prices showed a distinct harm: attention pulled away from key information.
- Regulators targeted celebrations **tied to transaction frequency** (Massachusetts order wording). Petawang has no transactions, but the transferable principle is: never reward or celebrate a financial action, and never use motion that pulls attention away from explanatory information.
- The flashing-prices finding applies directly to animated figures. Red/green flicker on changing numbers lowered information-seeking. For Petawang, a take-home or deduction figure that flashes colour on every recalculation is the closest analogue to avoid.
- Petawang's "no celebration effects" rule matches regulatory direction and the evidence, although the evidence shows confetti itself is weakly harmful in trading. The stronger justification is tone and neutrality, not measured harm.

### Gaps
- The Massachusetts consent order text (mass.gov / sec.state.ma.us) was not read directly. The "cease celebratory imagery" wording comes from press summaries.
- FCA Consumer Duty text on design/DEPs, and any 2025–26 FCA follow-up (e.g. multi-firm reviews of trading apps): not researched.
- No BNM or SC gamification or dark-pattern guidance found. This may be a real absence or an indexing gap, so check bnm.gov.my and sc.com.my directly.
- Publication year and volume of the Chapkovski et al. final paper not confirmed.
- Other jurisdictions (EU ESMA, Ontario OSC policy, Australia ASIC) not covered beyond the OSC experiment.

## 4. What motion builds trust vs feels manipulative (UX evidence)

### Takeaway
UX authorities converge on one rule: motion earns its place when it explains a change (feedback, state change, spatial continuity, preventing disorientation), and it becomes a liability when decorative, overused, time-filling, or used to create urgency. Skeleton screens help perceived speed for full-page loads under about 10 seconds, but the evidence is mixed and they do not replace real performance.

### Cited Findings
- NN/g (Page Laubheimer, "The Role of Animation and Motion in UX", 12 Jan 2020): "Animation in UX must be unobtrusive, brief, and subtle." Legitimate uses are feedback, state/mode changes, spatial metaphors and navigation, preventing disorientation (accordions, anchor links, overlays), and signifiers. Harms: irrelevant motion distracts, competing animations cancel each other out, and time-filling transition animations frustrate test participants. **Motion used to create urgency or fear of loss, such as a flashing countdown, is a dark pattern.** It warns against "surface-level delight" that wears thin, and notes one limited animation can help, but "Were animations widespread throughout the site, this animation would be a distracting usability problem." — [NN/g](https://www.nngroup.com/articles/animation-purpose-ux/)
- NN/g (Alita Kendrick, "Microinteractions in User Experience", 21 Oct 2018): microinteractions are trigger-feedback pairs that "convey system status, support error prevention, and communicate brand"; they "shouldn't be fluffy and should always serve a purpose". **A comical pull-to-refresh for a professional, reliable brand is "ill-advised."** Animation should be short-lived "as opposed to being inappropriately permanent". — [NN/g](https://www.nngroup.com/articles/microinteractions/)
- NN/g on skeleton screens: use them for waits under about 10 seconds. They are "one extra tool" and "do not replace performance-optimization efforts", and they reduce perceived load time for full-page loads. — [NN/g skeleton screens](https://nngroup.com/articles/skeleton-screens/); [NN/g video](https://www.nngroup.com/videos/skeleton-screens-vs-progress-bars-vs-spinners/)
- Contrary evidence: a 2017 Viget test reportedly found skeletons had the *longest* perceived wait (2.82s vs spinner 2.41s vs blank 2.29s). Another claim says left-to-right shimmer feels shorter than pulsing. Both are secondary, and the original data was not read. — [uxdesign.cc](https://uxdesign.cc/what-you-should-know-about-skeleton-screens-a820c45a571a?gi=bd3aa11ba5d4)
- FCA 2024: flashing red/green prices "conveying no additional information" lowered engagement with key information by 10%. This is the only quantified evidence found that an attention-grabbing numeric animation harms comprehension in finance. — [FCA PDF](https://www.fca.org.uk/publication/research-notes/research-note-digital-engagement-practices-trading-apps-experiment.pdf)
- Monzo's "good friction" and predictability-first principles are a practitioner view on calm vs hype. — [Monzo blog](https://monzo.com/blog/2022/11/04/how-we-design-magic-moments-at-monzo)
- The SEC 2021 RFI list of DEPs ("celebrations for trading; visual cues") is a regulator-defined catalogue of motion and visual patterns to avoid in finance. — [Davis Polk](https://www.davispolk.com/insights/client-update/it-s-all-fun-and-games-sec-requests-information-digital-engagement-practices)

### Inferences
- Trust-building motion for Petawang: show where a number came from (a deduction segment growing or shrinking in place in the stacked bar), keep the user oriented when sections expand, confirm input was registered, and use quiet skeletons for any real wait. Manipulative or trivialising motion to avoid: anything that celebrates a figure, flickers colour on change, loops for attention, or suggests urgency.
- Baymard: no finance-specific motion research was found. The guidance here rests on NN/g, W3C and regulator evidence.

### Gaps
- No peer-reviewed study was found that directly measures *trust* as a function of UI animation in finance apps. The trust claims are expert guidance plus indirect evidence (FCA attention effect).
- NN/g progress-indicator thresholds (1s / 2–10s / >10s) came only via a third-party blog and were not verified.

## 5. Animated numbers (counting up a balance or take-home figure): readability, screen readers, trust, rapid input

### Takeaway
Rolling or counting digits are an established fintech pattern (Robinhood's Ticker). The documented risks are accessibility (live regions announcing every intermediate value), vestibular motion (a WCAG 2.3.3 concern), and a trading-app or slot-machine association. The consensus approach: animate visually, announce once, and keep a static true value in the DOM. No source documents how apps handle animation during rapid typing, so that guidance is inference.

### Cited Findings
- An `aria-live` region announces whenever its content changes. A developer demo showed a live-updating number making the screen reader interrupt itself, fall behind, and catch up only after a long idle period. — [Frontend Masters](https://frontendmasters.com/courses/accessibility-v2/aria-solution) (search-summary level)
- MDN: `role="timer"` has an implicit `aria-live="off"`. Its example switches to an alert only once at a threshold, giving one announcement instead of one per tick. — [MDN ARIA timer role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/timer_role)
- Bitwarden's TOTP countdown announces only while the copy button has focus, because otherwise it "would have constantly made announcements". — [Bitwarden PR #2660](https://github.com/bitwarden/clients/pull/2660)
- A proposal in a character-counter discussion: use `role="status"` (polite) or a hidden live region that updates only after the user pauses for a couple of seconds. It was flagged as needing user testing. — [wet-boew GCWeb issue #968](https://github.com/wet-boew/GCWeb/issues/968)
- Keep a textual version of the value in the DOM for assistive tech, with live updates as a separate concern. — [react-retro-hit-counter issue #2](https://github.com/joshwcomeau/react-retro-hit-counter/issues/2)
- California's state web template number-counter component advises against reusing the counter across multiple sections and calls for testing with VoiceOver/NVDA each release. — [CA Web Standards: number counter](https://template.webstandards.ca.gov/components/number-counter.html)
- WCAG 2.3.3: interaction-triggered motion must be disableable unless essential, and `prefers-reduced-motion` is the mechanism. — [W3C](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
- FCA 2024: animated red/green price flicker reduced information-seeking. — [FCA PDF](https://www.fca.org.uk/publication/research-notes/research-note-digital-engagement-practices-trading-apps-experiment.pdf)

### Inferences (not sourced; design reasoning for the report writer)
- **Readability**: a count-up from 0 to the take-home figure makes the user wait for the answer and briefly shows false values. That fits "reveal" or "hype" more than "explain". An odometer-style roll only on the digits that changed (Ticker-style), kept short, signals "this changed" with less false information than a full count-up.
- **Rapid typing**: the safe pattern is to update the figure immediately (or after a short debounce) with no count-up, or to interrupt and retarget any in-flight tween instead of queuing animations. For screen readers, announce the settled value once after input pauses through a polite or status region, never per frame.
- **Trust**: a slot-machine spin (all digits cycling) reads as gambling and echoes the DEP literature. A brief cross-fade or vertical nudge on changed digits is the restrained version. Avoid red/green flashing on change.
- **Reduced motion**: swap the digit roll for an instant change or an opacity cross-fade.

### Gaps
- No usability study found on count-up animations and comprehension or trust for financial figures.
- No documentation found of how any named fintech app throttles balance animation during rapid change.

## 6. "Subtle fun" done well in serious products

### Takeaway
The best-documented model is Monzo: a few chosen "magic moments" (card-freeze frost, a playful drag, illustration-based achievements) on top of a predictable base, with explicit rules about rarity, plus a reduced-motion option. NN/g supports restrained delight that serves a purpose, and warns that comic touches on a "professional, reliable" brand are ill-advised.

### Cited Findings
- Monzo's frost animation on card freeze is a metaphor-carrying state change: it explains the card's new state while adding charm. — [Monzo blog](https://monzo.com/blog/2022/11/04/how-we-design-magic-moments-at-monzo)
- Monzo's restraint rules: "if everything is a highlight then nothing is"; most of the time the job is to help people finish tasks and get out of the way. Magic can be just microcopy. — [Monzo blog](https://monzo.com/blog/2022/11/04/how-we-design-magic-moments-at-monzo)
- Monzo added a reduced-motion option to its most animation-heavy feature (Year in Monzo). — [Monzo blog](https://monzo.com/blog/building-year-in-monzo-as-told-by-engineering)
- Nubank: illustration motion that is "faint" and minimal (transparency, layering), governed by internal guidelines; motion is meant to "help the users understand". — [illo](https://illo.tv/nubank-illustration-system); [Building Nubank](https://building.nu.com/nu-brand-system/)
- NN/g: delight is not the goal, and "surface-level delight" wears thin. Microinteractions may communicate brand, but comical touches on a "professional, reliable" brand are "ill-advised". Asana's unicorn is cited as an example of delight beyond function in a playful brand. — [NN/g animation](https://www.nngroup.com/articles/animation-purpose-ux/); [NN/g microinteractions](https://www.nngroup.com/articles/microinteractions/)
- Cash App's 3.0 motion work documented "how and when to use each pattern", governing delight through a system rather than one-off flourishes. — [craigdehner.com](https://craigdehner.com/cash-app/)

### Inferences
- A rule set that fits Petawang's calm-friend voice and "no celebration effects":
  - (1) Fun lives in state changes and empty or illustrative surfaces, never on financial outcomes.
  - (2) At most one or two signature moments, such as a gentle spring on a toggle or a soft draw-in of a projection line on first view only.
  - (3) Use the same easing family everywhere for predictability.
  - (4) Never loop, and never replay on every recalculation.
  - (5) Under `prefers-reduced-motion`, everything degrades to fades or instant changes.
  - (6) Playful empty-state illustration is acceptable because it sits outside any figure or signal.
- Draw-in of charts and stacked bars works best the first time a section appears, or when the user changes an input, with segments morphing from old to new values (continuity) rather than redrawing from zero (re-reveal).

### Gaps
- No documented chart draw-in practice from a named fintech was found (no Wise, Monzo, Starling or Apple sources on chart motion).
- No first-party evidence on how teams measure whether delight "overwhelms" (e.g. A/B results), only principles.

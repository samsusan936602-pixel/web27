const readMinutes = article => {
  const text = JSON.stringify({
    intro: article.intro,
    sections: article.sections,
    checklist: article.checklist,
    notice: article.notice,
  });
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(3, Math.ceil(words / 220));
};

const ARTICLE_BLUEPRINTS = [
  {
    slug: 'how-to-make-soap-at-home',
    title: 'How to Make Soap at Home: The Complete Beginner Path',
    tag: 'Soap Making Guide',
    img: 'assets/img/scenes/article-1.svg',
    excerpt: 'Cold process, hot process, or melt-and-pour — pick your path, gather your tools, and pour your first batch this weekend.',
    relatedCategory: 'mixing',
    intro: 'Soap making becomes easier to plan when you choose the process before you buy equipment. Melt-and-pour is the most approachable first project because the soap base has already completed saponification. Cold process gives you broad control over oils, shape, color, and finish, but it uses sodium hydroxide and requires careful measurement, protective equipment, and curing time. Hot process uses the same core chemistry while adding heat to accelerate saponification. None of the three is inherently the best choice; the right starting point depends on your comfort with chemistry, available workspace, time, and the kind of bar you want to make.',
    sections: [
      {
        heading: 'Choose a process that matches your experience',
        paragraphs: [
          'For a first afternoon project, melt-and-pour lets you practice cutting, melting, scenting, coloring, pouring, unmolding, and packaging without handling raw lye solution. It is useful for learning how molds behave and how quickly a design changes as soap cools. Cold process is appropriate when you are ready to work from a verified formula, use an accurate digital scale, and control temperatures and trace. Hot process adds a cooking stage and produces a more rustic texture, so it is usually easier after you understand cold-process measurements.',
          'Do not improvise a lye amount from percentages or substitute oils without recalculating a formula in a reputable soap calculator. Sodium hydroxide is determined by the exact fatty-acid profile and weight of every oil. A recipe that is safe with one oil blend may be unsafe after a seemingly small substitution.',
        ],
        bullets: [
          'Melt-and-pour: fastest setup, no raw lye handling, limited formula control.',
          'Cold process: maximum design control, precise chemistry, four-to-six-week cure is common.',
          'Hot process: precise chemistry plus active cooking, shorter finishing timeline, rustic appearance.',
        ],
      },
      {
        heading: 'Prepare a dedicated, controlled workspace',
        paragraphs: [
          'Choose a stable counter with good lighting, ventilation, running water nearby, and enough room to separate clean tools from used tools. Keep children, pets, food, and drinks outside the work area. Cover vulnerable surfaces and decide where a freshly poured mold can remain undisturbed. Use soap-only containers and tools; equipment that has contacted raw soap batter or lye solution should not return to food preparation.',
          'For cold or hot process, wear splash goggles, chemical-resistant gloves, long sleeves, long pants, and closed shoes. Use heat-safe, lye-compatible containers. Avoid aluminum because it reacts with sodium hydroxide. Always add sodium hydroxide to the measured water, never water to sodium hydroxide, and avoid breathing the initial fumes. Follow the safety directions supplied with the chemical and have a clear spill-response plan before mixing.',
        ],
        bullets: [
          'Digital scale that reads in small increments.',
          'Heat-safe mixing vessels and a silicone spatula.',
          'Accurate thermometer where the chosen formula calls for one.',
          'Mold sized to the verified batch weight.',
          'Paper batch record for every measured ingredient and observation.',
        ],
      },
      {
        heading: 'Run the first batch as a learning batch',
        paragraphs: [
          'Use a small, verified formula from a reputable educator or supplier and read the entire method before opening ingredients. Weigh each ingredient separately, label containers when helpful, and check every number against the written formula. Keep the first design simple. One color and one fragrance, or an unscented batch, makes it easier to understand emulsification, trace, pour behavior, insulation, release, and cure without several variables changing at once.',
          'Record room temperature, ingredient temperatures, mixing time, mold used, pour time, unmolding time, cut time, and anything unexpected. A useful batch note is specific: “batter thickened 45 seconds after fragrance” is more actionable than “moved fast.” Photograph the cut surface and note changes during cure. These records turn the second batch into an informed adjustment instead of another guess.',
        ],
      },
      {
        heading: 'Finish, cure, and evaluate',
        paragraphs: [
          'Melt-and-pour bars can usually be packaged after they are fully cool and dry, although humidity protection may be important. Cold-process bars normally need airflow and several weeks of cure; follow the verified formula and evaluate hardness and weight rather than relying only on the calendar. Hot-process bars also benefit from drying time even though active saponification has been accelerated.',
          'Before gifting or selling a bar, confirm that it was made from a verified formula, measured correctly, cured appropriately, and labeled according to the rules that apply where it will be sold. If a batch has separated, contains liquid pockets, shows unexplained crystals, or was measured incorrectly, quarantine it instead of assuming it is safe.',
        ],
      },
    ],
    checklist: [
      'Select melt-and-pour, cold process, or hot process before buying tools.',
      'Use a verified formula and recalculate every oil substitution.',
      'Prepare PPE and a soap-only workspace before handling ingredients.',
      'Measure by weight with an accurate digital scale.',
      'Record the complete batch from setup through cure.',
      'Quarantine any batch with uncertain measurements or unexplained defects.',
    ],
    notice: {
      label: 'Safety first',
      body: 'Sodium hydroxide can cause severe chemical burns. Use appropriate PPE, ventilation, compatible containers, and a verified formula. This guide is an overview, not a substitute for chemical safety instructions or supervised training.',
    },
  },
  {
    slug: 'choosing-your-first-soap-mold',
    title: 'Choosing Your First Soap Mold: Shape, Loaf, or Designer?',
    tag: 'Soap Making Guide',
    img: 'assets/img/scenes/article-2.svg',
    excerpt: 'The mold you choose decides your bar size, your curing time, and honestly, your whole aesthetic. Here is how to choose well.',
    relatedCategory: 'molds',
    intro: 'A mold is more than a container. It controls the total batch capacity, the proportions of the finished bar, the amount of surface available for decoration, the way heat moves through the soap, and the cutting work that follows. The best first mold is not the most elaborate one. It is the mold whose capacity you can calculate confidently, whose liner or release method you understand, and whose finished bar matches how you intend to use, package, or sell it.',
    sections: [
      {
        heading: 'Start with the finished bar',
        paragraphs: [
          'Decide whether you want individual cavity bars, a loaf cut into repeated bars, or a slab divided in two directions. Cavity molds reduce cutting and make decorative shapes easy, but every cavity must be filled consistently. Loaf molds are forgiving, compact, and well suited to simple swirls or layered tops. Slab molds expose a wide surface for complex designs and larger batches, but they require a reliable cutting plan and more workspace.',
          'Measure a bar or package you already like. Note width, height, thickness, and target weight after cure. Packaging should be part of this decision: a beautiful bar that does not fit your band or box creates unnecessary rework. Remember that soap loses water and weight during cure, so fresh-cut weight is not the same as finished weight.',
        ],
        bullets: [
          'Cavity molds: no loaf cutting, consistent shapes, slower to fill one cavity at a time.',
          'Loaf molds: efficient small batches, flexible tops and swirls, requires cross-cutting.',
          'Slab molds: broad design surface and high capacity, requires lengthwise and crosswise cuts.',
        ],
      },
      {
        heading: 'Calculate capacity before pouring',
        paragraphs: [
          'Use the mold maker’s stated working capacity when it is available and verify whether the number refers to oil weight, total batter weight, fluid volume, or finished soap. Those values are not interchangeable. For a rectangular interior, measure length, width, and usable fill height. A conservative fill line prevents overflow and leaves room for a textured top.',
          'Match the verified recipe to the mold instead of topping off by eye. If the mold is larger than the recipe, plan a shallower bar or choose a smaller mold. If the recipe is larger, divide the batter into a prepared secondary mold rather than overfilling. Keep a capacity note with each mold so future batches do not depend on memory.',
        ],
      },
      {
        heading: 'Compare mold materials and support',
        paragraphs: [
          'Flexible silicone releases cleanly when the soap is firm enough, but large silicone liners often need a rigid wood or HDPE support box to keep the sides straight. Wood provides insulation and structural support, yet it normally needs freezer paper or a fitted silicone liner. HDPE is durable, nonabsorbent, and easy to wipe down; designs vary, so follow the stated temperature and cleaning limits. Individual rigid plastic molds can work for melt-and-pour, but material compatibility and maximum temperature still matter.',
          'Inspect seams, corners, liner thickness, lid clearance, and how the mold will be lifted when full. Handles and removable sides are useful on large molds, but they do not replace safe lifting. A full production mold can be heavy and awkward. Confirm the empty and filled weight before committing to a high-capacity format.',
        ],
      },
      {
        heading: 'Plan release, cutting, and repeatability',
        paragraphs: [
          'A loaf or slab is only as repeatable as its cutting system. Map the interior dimensions to the intended bar thickness and account for end trimming. If you use a cutter, confirm that the loaf width and height fit its opening. For cavity molds, check whether the cavity volume and shape allow the bar to dry evenly and sit securely on a curing rack.',
          'Release timing depends on formula, water content, additives, temperature, and mold material. Pulling soft soap from silicone can dent corners; leaving some formulas too long can make cutting difficult. Record unmolding and cutting times for every mold and formula combination. The goal is a repeatable window, not a universal number.',
        ],
      },
    ],
    checklist: [
      'Choose the finished bar dimensions and packaging first.',
      'Confirm whether listed capacity means oils, batter, volume, or finished soap.',
      'Use a support box for flexible large silicone liners.',
      'Confirm the filled mold can be moved safely.',
      'Match the mold dimensions to the available cutter.',
      'Record fill line, unmolding time, and cut plan for every mold.',
    ],
    notice: {
      label: 'Capacity note',
      body: 'Do not convert a supplier capacity directly into a recipe without confirming what that capacity measures. Use a verified formulation method and keep a prepared overflow mold nearby.',
    },
  },
  {
    slug: 'clean-cuts-every-time',
    title: 'Clean Cuts Every Time: Wire Cutters vs Knives',
    tag: 'Tutorials',
    img: 'assets/img/scenes/article-3.svg',
    excerpt: 'Drag marks and crumbly edges are a tool problem, not a talent problem. A guide to cutting like a production shop.',
    relatedCategory: 'cutting',
    intro: 'Clean soap cuts come from the combination of timing, loaf temperature, tool geometry, measurement, and a steady motion. A sharper or more expensive tool cannot rescue every loaf, and a basic knife can perform well when the soap is ready. Choose the cutter that matches your batch volume and bar standard, then build a repeatable cutting routine around it.',
    sections: [
      {
        heading: 'Choose the tool for the output you need',
        paragraphs: [
          'A long, straight, non-serrated knife is flexible for occasional loaves and unusual dimensions. It is easy to clean and requires little storage, but consistent thickness depends on a guide and careful technique. A single-wire cutter creates a narrow cut with less surface drag and works well with a measuring box or adjustable stop. A multi-bar cutter produces many equal bars in one pass and is efficient for repeated production, but the loaf must fit the frame and the fixed wire spacing must match the target bar.',
          'Wavy cutters create a decorative face rather than a precision production cut. Bench scrapers and short kitchen knives may be useful for trimming, but their geometry can encourage rocking or wedging. Whatever tool you choose, reserve it for soap and inspect the cutting edge or wire before every session.',
        ],
        bullets: [
          'Knife plus guide: flexible sizing and low setup cost.',
          'Single wire: clean face and adjustable repeated cuts.',
          'Multi-bar wire frame: fastest repeated spacing for compatible loaves.',
        ],
      },
      {
        heading: 'Cut inside the right timing window',
        paragraphs: [
          'Soap that is too soft can smear, bow, or collect on the tool. Soap that is too hard can crumble, fracture at the base, or break a wire. The correct window changes with formula, water content, salt, sugar, waxes, temperature, insulation, and loaf size. Start checking earlier than you think and use a gentle fingertip test on an inconspicuous end. The loaf should hold its shape while accepting a clean cut without cracking.',
          'If the center is warmer or softer than the edges, let the loaf equalize before cutting. For formulas that become brittle quickly, prepare the cutting station before unmolding. Record pour, unmold, and cut times so the next batch begins with evidence.',
        ],
      },
      {
        heading: 'Set up for square, repeatable bars',
        paragraphs: [
          'Square the loaf ends before measuring production bars. Use a stop block, marked guide, or fixed wire spacing instead of estimating each cut. Place the loaf against the reference surface without compressing it. Make one smooth, controlled downward movement. Sawing introduces ridges; twisting the tool can distort the face.',
          'For a knife, keep the blade vertical and let its length do the work. For a wire, verify tension according to the tool instructions and lower the frame evenly. Do not overtighten a replacement wire in an attempt to improve the cut; excessive tension can damage the tool or create a sudden break.',
        ],
      },
      {
        heading: 'Diagnose marks before changing tools',
        paragraphs: [
          'Small drag marks often come from botanicals, hard color particles, or soap buildup on the cutting surface. Clean the blade or wire between passes when the formula leaves residue. A chipped lower edge can mean the loaf is too hard, the wire is dull or loose, or the final portion is unsupported. A bowed face may indicate soft soap, uneven downward pressure, or a loaf that is not square against the guide.',
          'Keep a finished sample from a good batch and compare thickness, squareness, and surface quality. Production consistency improves when the same person or team follows the same sequence: inspect, square, measure, cut, clean, and rack.',
        ],
      },
    ],
    checklist: [
      'Match the cutter opening and spacing to the loaf dimensions.',
      'Check the loaf before it becomes brittle.',
      'Square the end before measuring saleable bars.',
      'Use a guide or stop instead of estimating thickness.',
      'Clean residue from the cutting surface between passes.',
      'Record cut timing and defects with the batch notes.',
    ],
    notice: {
      label: 'Tool safety',
      body: 'Cutters, blades, and tensioned wires can cause injury. Keep hands outside the cutting path, stabilize the tool on a clear surface, and follow the manufacturer’s replacement and tension instructions.',
    },
  },
  {
    slug: 'pricing-handmade-soap-for-etsy',
    title: 'Pricing Handmade Soap for Etsy Without Undervaluing Yourself',
    tag: 'Business Tips',
    img: 'assets/img/scenes/article-4.svg',
    excerpt: 'Materials, time, packaging, fees — the real math behind a bar that sells and a business that lasts.',
    relatedCategory: 'business',
    intro: 'A sustainable price begins with the cost of producing one saleable bar, not with a competitor’s listing or a round number that feels comfortable. Handmade soap carries direct materials, packaging, labor, overhead, selling fees, waste, and the cost of maintaining safe, repeatable production. A simple worksheet turns those costs into a price you can explain and update. Keep the worksheet tied to a specific formula, package, batch size, and sales channel. When any of those inputs changes, update the cost before deciding whether the retail price can stay the same.',
    sections: [
      {
        heading: 'Calculate direct batch cost',
        paragraphs: [
          'Record the actual quantity and landed cost of every oil, additive, color, scent, and consumable used in the batch. Landed cost includes shipping and any unavoidable purchasing cost, divided across the units received. Add the packaging used for each bar, including bands, boxes, labels, inserts, shrink film, and tamper evidence where applicable.',
          'Divide total batch cost by the number of saleable bars, not the number you hoped to cut. Samples, damaged bars, end pieces, test units, and normal production loss still consumed material. A small waste allowance keeps one imperfect cut from erasing the margin.',
        ],
        bullets: [
          'Ingredients used at landed unit cost.',
          'Packaging and labels per saleable bar.',
          'Consumables such as gloves, paper, and cleaning materials.',
          'Normal test, trim, and damage allowance.',
        ],
      },
      {
        heading: 'Pay for labor and overhead',
        paragraphs: [
          'Track active labor for setup, weighing, making, cleanup, cutting, labeling, photography, listing maintenance, picking, packing, and customer service. Cure time is not active labor, but the racks and space used during cure are part of overhead. Choose an hourly labor rate deliberately instead of treating your time as free.',
          'Overhead includes insurance, licenses, bookkeeping, equipment depreciation, utilities, studio space, software, market fees, and shared shipping supplies. Allocate overhead with a consistent method, such as a monthly amount divided by expected saleable units. Review the assumption when volume changes.',
        ],
      },
      {
        heading: 'Account for marketplace and fulfillment costs',
        paragraphs: [
          'Marketplace listing, transaction, payment-processing, advertising, and currency fees can change. Use the current fee schedule for your account and destination rather than copying an old percentage from a blog. If shipping is included in the advertised price, model the likely zone and package weight. If shipping is charged separately, packaging labor and materials still belong in the product economics.',
          'Discounts also need a budget. A price that only works at full retail may become unprofitable during a promotion. Test the planned coupon, free-shipping threshold, and replacement allowance against the worksheet before publishing them.',
        ],
      },
      {
        heading: 'Build retail and wholesale prices from the same facts',
        paragraphs: [
          'Add the required profit to the complete unit cost rather than applying a markup to ingredients alone. Compare the result with the market only after the cost floor is known. If the price feels too high, investigate batch efficiency, package choices, purchasing quantities, and product positioning; do not quietly remove labor from the calculation.',
          'Wholesale pricing must leave room for both the maker and retailer. Define minimum quantities, case packs, lead times, payment terms, and who pays freight. Recalculate when a buyer requests custom packaging or labeling. A wholesale order with special handling is not automatically more efficient.',
        ],
      },
    ],
    checklist: [
      'Use landed ingredient cost, not shelf price alone.',
      'Divide by saleable bars after normal loss.',
      'Include active production and fulfillment labor.',
      'Allocate monthly overhead consistently.',
      'Use the current marketplace fee schedule.',
      'Test promotions and wholesale terms before publishing prices.',
    ],
    notice: {
      label: 'Pricing reality',
      body: 'This framework helps organize costs but does not guarantee sales or profit. Taxes, marketplace fees, insurance, and local requirements vary; verify the numbers that apply to the business and selling channel.',
    },
  },
  {
    slug: 'packaging-that-sells',
    title: 'Packaging That Sells: Kraft, Windows, and Labels That Convert',
    tag: 'Business Tips',
    img: 'assets/img/scenes/article-5.svg',
    excerpt: 'Shoppers judge the box before the bar. The packaging system that turns browsers into repeat customers.',
    relatedCategory: 'packaging',
    intro: 'Soap packaging has several jobs at once: protect the bar, allow appropriate airflow or moisture control, carry required information, fit the sales channel, and make the product easy to recognize. The best package is not necessarily the most elaborate one. It is the system your team can apply consistently, store efficiently, and replace without changing the bar or label at the last minute.',
    sections: [
      {
        heading: 'Choose the level of enclosure',
        paragraphs: [
          'A paper band uses little material and leaves most of the bar visible, but it offers limited abrasion and shipping protection. A folding box creates clean surfaces for labeling and stacking. A window lets customers see color and texture while still protecting edges, although the opening can reduce printable area and may expose the bar to handling. Bags, wraps, and shrink films offer different moisture and tamper properties; confirm that the material suits cured soap and the intended storage conditions.',
          'Begin with the sales environment. A local market display has different handling and weather exposure than a parcel traveling across several shipping zones. Test the package after a week on the curing-room shelf, a day in a market tote, and a realistic shipping simulation.',
        ],
        bullets: [
          'Band: minimal coverage, visible bar, low stacking protection.',
          'Box: printable faces, stronger edges, more storage volume.',
          'Window box: visible product with partial protection.',
          'Bag or wrap: flexible protection; material and moisture behavior matter.',
        ],
      },
      {
        heading: 'Fit the cured bar, not the fresh cut',
        paragraphs: [
          'Measure several fully cured bars from different positions in the loaf. Handmade dimensions vary, and water loss changes weight and sometimes size. Use the largest normal cured dimensions as the starting point, then add only the clearance needed for easy packing. Excess space makes the bar move; too little space slows packing and damages corners.',
          'Create one physical package sample before ordering quantity. Pack it with the final label, insert, and seal. Check whether the ingredient panel remains readable, the barcode scans if one is used, and the package sits square on a shelf or display.',
        ],
      },
      {
        heading: 'Build a clear information hierarchy',
        paragraphs: [
          'The front should identify the product quickly. Supporting panels can carry net quantity, ingredient declaration, business identity, batch or lot reference, directions, and warnings as required. Requirements depend on the claims made, the jurisdiction, and how the product is regulated. Review current authoritative guidance rather than copying a competitor’s label.',
          'Use type that remains readable after printing at final size. Maintain contrast and leave enough quiet space around dense regulatory copy. Decorative scripts should not carry essential information. If the package has a window, test label placement against every expected bar color.',
        ],
      },
      {
        heading: 'Standardize packing as a production step',
        paragraphs: [
          'Store boxes flat where possible, group labels by product and batch, and keep a packing sample at the station. Define the sequence: verify cure release, inspect the bar, match the batch, apply the package, check the label, and count the finished unit. A simple station reduces mismatched labels and makes training easier.',
          'Order a small print run before committing to a large quantity. Evaluate scuffing, adhesive performance, color consistency, humidity, and shipping damage. Record revisions with a date so old and new labels are not mixed accidentally.',
        ],
      },
    ],
    checklist: [
      'Match enclosure to market handling and shipping exposure.',
      'Measure multiple fully cured bars.',
      'Test a physical package with the final label.',
      'Verify required information with current authoritative guidance.',
      'Use readable type and adequate contrast.',
      'Run a small packaging test before ordering volume.',
    ],
    notice: {
      label: 'Label review',
      body: 'Labeling requirements vary by product claims and jurisdiction. Treat competitor packaging as inspiration only and verify current requirements with authoritative sources or a qualified professional.',
    },
  },
  {
    slug: 'first-farmers-market-checklist',
    title: 'Your First Farmers Market: The Complete Table Checklist',
    tag: 'Business Tips',
    img: 'assets/img/scenes/article-6.svg',
    excerpt: 'Displays, signage, stock counts, and the one thing most new vendors forget. Walk in prepared.',
    relatedCategory: 'business',
    intro: 'A first market feels calmer when the booth is treated as a small temporary shop. Every item needs a place, every price needs to be visible, and the setup must handle weather, payment, sampling rules, restocking, and breakdown without depending on memory. Pack from a written layout and rehearse the full table before market day. Time the rehearsal from closed bins to a finished display, then reverse the process for breakdown. This exposes missing tools, unstable displays, bins that cannot be reached, and a table arrangement that takes longer than the organizer’s setup window.',
    sections: [
      {
        heading: 'Confirm the market requirements',
        paragraphs: [
          'Read the vendor agreement, arrival window, parking instructions, insurance requirements, tent-weight rules, product restrictions, sales-tax responsibilities, power limits, and cancellation policy. Ask the organizer how booth spaces are marked and whether tables, chairs, or canopies are included. Keep the confirmation and contact number available offline.',
          'Verify the licenses, registrations, labeling, and payment obligations that apply to the business and location. Market acceptance does not replace those requirements. If samples are planned, confirm whether the organizer or local authority has separate handling rules.',
        ],
        bullets: [
          'Booth dimensions and assigned location.',
          'Arrival, vehicle access, and breakdown times.',
          'Tent weights, weather, and power rules.',
          'Insurance, tax, and product documentation.',
        ],
      },
      {
        heading: 'Plan inventory and table hierarchy',
        paragraphs: [
          'Choose a focused range instead of placing every experiment on the table. Count opening stock by product and batch, pack backstock separately, and decide the threshold for restocking the display. Use height to make the table visible, but keep displays stable and products within comfortable reach. Keep heavier products low and verify that shelves cannot tip when one item is removed.',
          'Place a clear business sign above or behind the display, category or scent signs near groups, and readable prices next to products. Customers should not need to ask the price of every bar. Keep the front edge uncluttered so purchases can be gathered and checked. Prepare concise answers for ingredients, bar weight, cure, fragrance, use, and care, and never invent an answer when the correct information is not available.',
        ],
      },
      {
        heading: 'Prepare payment and packing',
        paragraphs: [
          'Test the card reader, phone, hotspot, charging cable, battery pack, cash float, and receipt process before leaving. Decide how to record sales if connectivity fails. Bring bags or wrapping appropriate to the products, plus spare labels, tape, scissors, pens, and a small waste container.',
          'Separate personal items from inventory and money. Keep cash secured and never leave the booth unattended. If one person is staffing the table, arrange a break plan with the organizer or a trusted neighboring vendor.',
        ],
      },
      {
        heading: 'Rehearse weather, setup, and review',
        paragraphs: [
          'Outdoor markets require a weather plan. Use approved tent weights on every leg, waterproof bins for stock, clips for signs, tablecloth fasteners, and sun or rain protection that does not block neighboring booths. Do not improvise unsafe weights or attach a canopy to a vehicle.',
          'After the market, record opening stock, units sold, payment mix, common questions, display problems, weather effects, and requested products. Count inventory before combining it with studio stock. The review is what turns one market into a better second market.',
        ],
      },
    ],
    checklist: [
      'Vendor agreement, contact, license, insurance, and tax documents.',
      'Canopy, approved weights, table, chair, cloth, signs, and clips.',
      'Opening inventory count plus separated backstock.',
      'Tested card reader, charged phone, battery, and cash float.',
      'Bags, receipts, labels, tape, scissors, pens, and waste container.',
      'Water, weather protection, personal supplies, and a break plan.',
      'Post-market sales, inventory, and customer-question notes.',
    ],
    notice: {
      label: 'Outdoor safety',
      body: 'Follow the organizer’s tent and weather rules exactly. A canopy without approved weight on every leg can become dangerous even in a short wind gust.',
    },
  },
  {
    slug: 'curing-and-storing-bars',
    title: 'Curing and Storing Bars: Racks, Airflow, and Patience',
    tag: 'Tutorials',
    img: 'assets/img/scenes/article-7.svg',
    excerpt: 'Four to six weeks feels long until you set up a proper curing rack system. Then it runs itself.',
    relatedCategory: 'business',
    intro: 'Curing is an active production stage, not empty waiting time. A well-designed rack system gives bars stable airflow, keeps batches identifiable, makes inspections easy, and protects finished stock from heat, humidity, dust, fragrance transfer, and accidental mixing. The exact cure period depends on the verified formula and conditions, so use records and observation instead of a single universal calendar date. Design the rack capacity around the full production calendar: one new batch entering every week means several batches will occupy space at the same time. Reserve additional space for inspection, quarantine, and bars that need longer than the normal schedule.',
    sections: [
      {
        heading: 'Choose a stable curing location',
        paragraphs: [
          'Use a clean, dry, ventilated area away from direct sun, heaters, open windows, food preparation, pets, and strong odors. Avoid sealing fresh bars in plastic bins. Shelves should be level, washable, and strong enough for the planned load. Leave room to reach every batch without moving several others.',
          'Humidity and temperature affect water loss. A small room hygrometer helps explain why one season cures differently from another. Air movement should be gentle and continuous; a fan aimed directly at one side can dry bars unevenly or spread dust.',
        ],
        bullets: [
          'Stable shelf with open space around each tray.',
          'No direct sunlight or concentrated heat.',
          'No shared storage with food or strong fragrances.',
          'Room conditions recorded with the batch.',
        ],
      },
      {
        heading: 'Use compatible racks and spacing',
        paragraphs: [
          'Choose a rack or tray material appropriate for prolonged contact with the finished bars. If using lined trays, keep the liner flat and replace it when damaged. Space bars so air can move around the broad faces and edges. Do not stack uncured bars unless the verified process specifically supports it.',
          'Arrange each batch in a consistent order and leave a visible lane for its record card. Large operations benefit from numbered rack positions. Small studios can use removable tray labels. The important point is that a bar can always be traced back to its batch.',
        ],
      },
      {
        heading: 'Inspect and rotate with a schedule',
        paragraphs: [
          'Set inspection dates rather than relying on memory. Check for warping, surface moisture, unusual odor, color change, crystalline deposits, spots, or contamination. Rotate bars or trays if the rack creates a consistent difference between exposed surfaces, but handle gently and avoid unnecessary contact.',
          'Weight tracking can help show when water loss is slowing. Weigh the same marked sample bars on the same scale at consistent intervals. Stable weight is useful information, but it does not replace a verified formula, appropriate cure guidance, or evaluation of defects.',
        ],
      },
      {
        heading: 'Release and store finished inventory',
        paragraphs: [
          'Define a release check that includes batch identity, expected cure interval, appearance, odor, hardness, weight trend where used, package fit, and label match. Quarantine any batch with uncertain measurements, contamination, unexplained liquid, or other safety concern.',
          'Once released, store packaged bars in clean, dry conditions and rotate inventory by batch date. Avoid heat and prolonged sun that can fade color or affect fragrance. Keep finished stock separated from uncured stock, returns, samples, and damaged units so counts remain reliable.',
        ],
      },
    ],
    checklist: [
      'Select a clean, shaded, ventilated curing area.',
      'Use stable compatible racks with space around bars.',
      'Label every tray with batch and key dates.',
      'Inspect on scheduled dates and record room conditions.',
      'Track the same sample bars if using weight checks.',
      'Quarantine unexplained defects instead of packaging them.',
      'Separate released inventory from curing and damaged stock.',
    ],
    notice: {
      label: 'Formula-specific timing',
      body: 'Four to six weeks is common for many cold-process formulas, but it is not universal. Follow the verified formulation and evaluate the actual batch before release.',
    },
  },
  {
    slug: 'from-hobby-to-llc',
    title: 'From Hobby Kitchen to Small Batch Brand',
    tag: 'Business Tips',
    img: 'assets/img/scenes/article-8.svg',
    excerpt: 'When to formalize, what to buy first, and how to keep the joy while the orders grow.',
    relatedCategory: 'business',
    intro: 'A hobby becomes a business before it feels like a company. The shift usually begins when products are offered repeatedly, money is accepted, customer expectations form, and the maker needs consistent records and capacity. Formalizing does not mean buying every professional tool at once. It means separating decisions, documenting the process, and understanding the responsibilities attached to selling. Start by mapping what already happens from ingredient purchase through customer delivery. The gaps in that map usually reveal the first systems the business actually needs. Assign an owner and review date to each new procedure so the paperwork remains useful.',
    sections: [
      {
        heading: 'Separate product records from memory',
        paragraphs: [
          'Give every formula a controlled version and every batch a unique identifier. Record ingredient lots, measured weights, dates, process observations, cure release, packaging, and disposition. Keep older formula versions instead of overwriting them. A customer question or quality investigation should be traceable to a specific batch.',
          'Create written checks for weighing, production, cleanup, cutting, cure, release, labeling, packing, and returns. The documents can be simple, but they must match what actually happens. Repeatability is more valuable than a complicated system nobody follows.',
        ],
        bullets: [
          'Unique formula version and batch number.',
          'Ingredient and packaging lot references.',
          'Production, cure, release, and inventory records.',
          'Documented handling of damaged or returned units.',
        ],
      },
      {
        heading: 'Separate business money and obligations',
        paragraphs: [
          'Use dedicated bookkeeping categories and a separate account when appropriate. Record revenue, refunds, fees, materials, packaging, equipment, mileage, insurance, professional services, and taxes. Keep source documents. Clean records make pricing more accurate and make professional advice more efficient.',
          'Research the business registration, sales-tax, insurance, labeling, facility, and local requirements that apply to the products, claims, location, and sales channels. An LLC may be useful in some situations, but it is not a substitute for insurance, compliant products, contracts, or careful operations.',
        ],
      },
      {
        heading: 'Add capacity only at the real bottleneck',
        paragraphs: [
          'Measure time and errors before buying equipment. If weighing is slow, reorganize ingredients and batch sheets. If cutting varies, a guide or cutter may be the right investment. If cure space is full, more molds can make the problem worse. If packing delays orders, standardize packages before adding product variations.',
          'Estimate the filled weight, footprint, cleaning time, power needs, and storage of every larger tool. Build a realistic production calendar that includes cure capacity and finished inventory, not only pour days. Leave room for maintenance, rejected batches, and demand changes.',
        ],
      },
      {
        heading: 'Set boundaries for sales and growth',
        paragraphs: [
          'Define lead times, available quantities, custom-order rules, wholesale minimums, payment terms, return handling, and customer-service response times before a large order arrives. Put important terms in writing. Do not accept a volume or deadline that the current process cannot meet safely.',
          'Schedule periodic reviews of formula performance, complaints, costs, labels, insurance, and applicable rules. Bring legal, tax, accounting, insurance, or regulatory questions to a qualified professional familiar with the location and products. The goal is not to remove every uncertainty alone; it is to know which questions require expert review.',
        ],
      },
    ],
    checklist: [
      'Assign controlled formula versions and unique batch numbers.',
      'Separate business records, money, costs, and source documents.',
      'Review registration, tax, insurance, labeling, and local requirements.',
      'Measure the real production bottleneck before buying equipment.',
      'Set written lead times, custom rules, wholesale terms, and return handling.',
      'Review capacity, complaints, labels, costs, and compliance regularly.',
      'Use qualified legal, tax, accounting, insurance, or regulatory advice when needed.',
    ],
    notice: {
      label: 'Not legal or tax advice',
      body: 'Business structures, taxes, insurance, labeling, and product rules vary by location and claims. This planning overview is not legal, tax, accounting, or regulatory advice.',
    },
  },
];

const ARTICLES = ARTICLE_BLUEPRINTS.map(article => ({
  ...article,
  mins: readMinutes(article),
}));

module.exports = { ARTICLES, readMinutes };

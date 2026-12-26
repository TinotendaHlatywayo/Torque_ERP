export type InsuranceProduct = {
  slug: string
  name: string
  tagline: string
  summary: string
  coverages: { title: string; body: string }[]
}

export const CREDSURE_URL = 'https://credsure.co.zw/'

export const insuranceProducts: InsuranceProduct[] = [
  {
    slug: 'credit-insurance',
    name: 'Credit Insurance',
    tagline: 'Protect the money your business is owed.',
    summary:
      'Credit insurance protects businesses from customer non-payment, enabling safer credit extension and improved access to funding. Cover can apply to domestic and export credit risk.',
    coverages: [
      { title: 'Domestic credit', body: 'Cover for buyers who become insolvent or default on trade credit.' },
      { title: 'Export credit', body: 'Protection for export receivables across borders and buyer risk.' },
      { title: 'Funding support', body: 'A policy can be ceded to banks or financiers as collateral.' },
      { title: 'Claims and collections', body: 'Loss support when a buyer fails to pay, with a claims and collections process.' },
    ],
  },
  {
    slug: 'bonds-guarantees',
    name: 'Bonds & Guarantees',
    tagline: 'The paperwork behind contracts, customs and court obligations.',
    summary:
      'CredSure issues local bonds and guarantees required by contractors and importers, including customs and court bonds. A bond is the guarantor accepting responsibility for a contractual obligation.',
    coverages: [
      { title: 'Customs bonds', body: 'ATIP, warehouse, removal in transit, inward processing rebates and agents bonds for clearing and forwarding.' },
      { title: 'Contract bonds', body: 'Bid, performance, advance payment, retention and maintenance bonds.' },
      { title: 'Court bonds', body: 'Administration of estate, judicial management, liquidators and other Master of High Court requirements.' },
      { title: 'Railway ledger', body: 'Security for companies using National Railways of Zimbabwe carriage facilities on credit.' },
    ],
  },
  {
    slug: 'motor-insurance',
    name: 'Motor Insurance',
    tagline: 'Cover for private cars, commercial fleets and motorcycles.',
    summary:
      'CredSure offers three main motor cover options, so you can choose the protection that fits how the vehicle is used and what you can spend.',
    coverages: [
      { title: 'Full third party', body: 'Legal liability to third parties for damage to their property, death or bodily injury up to a limit.' },
      { title: 'Third party, fire and theft', body: 'Third party cover plus damage or loss caused by fire, theft or attempted theft.' },
      { title: 'Comprehensive', body: 'Loss or damage to your vehicle, theft of accessories or the vehicle, third party liability, medical expenses, litigation costs and towing.' },
      { title: 'Vehicle types', body: 'Private cars, commercial vehicles, motor traders and motorcycles.' },
    ],
  },
  {
    slug: 'home-combined',
    name: 'Home Combined',
    tagline: 'One policy for the property and the things inside it.',
    summary:
      'Home combined cover protects your property and belongings against a range of events, so a single policy covers the house and its contents.',
    coverages: [
      { title: 'Buildings', body: 'Cover for the structure of your home against insured events.' },
      { title: 'Contents', body: 'Cover for household belongings inside the property.' },
      { title: 'Burglary', body: 'Cover for theft of contents after forcible or violent entry or exit.' },
      { title: 'Personal belongings', body: 'Discuss valuable items and additional cover needs with an agent.' },
    ],
  },
  {
    slug: 'marine',
    name: 'Marine',
    tagline: 'Cargo and vessels, from origin to destination.',
    summary:
      'Marine cover handles loss or damage of ships, cargo, terminals and any property by which cargo is transferred, acquired or held between the points of origin and final destination.',
    coverages: [
      { title: 'Cargo', body: 'Goods in transit, warehouse to warehouse, on an all-risk basis with standard exclusions.' },
      { title: 'Hull', body: 'Loss or damage to the ship, yacht or motor boat, while on water, laid up or in transit, including outboard motors and ancillary equipment.' },
      { title: 'Import and export', body: 'Discuss single shipments or recurring transit cover with an agent.' },
    ],
  },
  {
    slug: 'farming',
    name: 'Farming',
    tagline: 'Cover for the farm, the crop and the livestock.',
    summary:
      'Farming cover protects property on the farm, including crop insurance, livestock insurance and tobacco hail cover from field to floor. Loan protection is available for contract farmers.',
    coverages: [
      { title: 'Crop insurance', body: 'Cover against insured crop losses during the season.' },
      { title: 'Livestock insurance', body: 'Cover for livestock against insured events.' },
      { title: 'Tobacco hail', body: 'Field-to-floor cover for tobacco growers.' },
      { title: 'Loan protection', body: 'Support for contract farmers carrying production loans.' },
    ],
  },
  {
    slug: 'engineering-insurance',
    name: 'Engineering Insurance',
    tagline: 'Cover for plant, machinery and construction work.',
    summary:
      'Engineering cover protects machinery, electronic equipment and construction projects against sudden loss or damage, with options for business interruption.',
    coverages: [
      { title: 'Electronic Equipment', body: 'Covers sudden damage to insured equipment on site, with optional data recovery and substitute equipment.' },
      { title: 'Machinery Breakdown', body: 'Unforeseen and sudden physical loss or damage to insured machinery from causes such as defects in casting.' },
      { title: 'Loss of Profits', body: 'Covers gross profit loss from business interruption after a machinery breakdown.' },
      { title: 'Contractors All Risks', body: 'Covers construction works and materials against unforeseen loss or damage, including debris clearance when listed; it can extend to public liability.' },
      { title: 'Erection All Risks', body: 'All-risk cover for projects of erection, testing and commissioning.' },
      { title: 'Plants All Risks', body: 'Covers plant and machinery against sudden physical loss or damage at the stated location or area.' },
    ],
  },
  {
    slug: 'liability',
    name: 'Liability',
    tagline: 'Protection when your business is held responsible.',
    summary:
      'Liability policies respond to legal claims made against your business or profession for injury, death or property damage.',
    coverages: [
      { title: 'Public Liability', body: 'Legal liability claims brought by the public for accidental death, injury or physical damage to property.' },
      { title: "Employer's Liability", body: 'Legal liability claims for accidental death, injury or illness to employees arising from their employment.' },
      { title: 'Professional Indemnity', body: 'Protection for professional firms such as solicitors, architects and accountants against loss from professional negligence.' },
      { title: 'Products Liability', body: 'For companies manufacturing goods, against legal liability for death, injury or property damage caused by faulty products.' },
      { title: 'Defective Workmanship', body: 'For businesses doing physical work, such as vehicle or machinery repairers, when a wrongly fitted component causes an accident.' },
      { title: 'Directors and Officers', body: 'Covers directors and officers for damages or defence costs from lawsuits about wrongful acts in their role, including criminal, regulatory and civil actions.' },
    ],
  },
  {
    slug: 'fire-and-accident',
    name: 'Fire And Accident',
    tagline: 'Property cover for fire, allied perils and accidents.',
    summary:
      'Fire and accident cover protects business property against fire and allied perils, with options for loss of profits.',
    coverages: [
      { title: 'Fire and Accident', body: 'Covers damage resulting from fire incidents and unforeseen accidents.' },
      { title: 'Business Protection', body: 'For small to medium businesses, covering all types of property other than that used for private and domestic purposes.' },
      { title: 'Assets All Risks', body: 'For larger businesses with sizeable asset bases, against fire and allied perils including storms, burst pipes, floods, impact, explosion, earthquake and aircraft.' },
      { title: 'Consequential Loss', body: 'Covers loss of or reduction in gross profit after business interruption caused by risks insured under the business protection or assets all risks policy.' },
    ],
  },
  {
    slug: 'assets-all-risk',
    name: 'Assets All Risk',
    tagline: 'The everyday assets that keep a business running.',
    summary:
      'Assets all risk covers movable and financial assets against theft, transit damage and dishonesty, among other insured perils.',
    coverages: [
      { title: 'Money', body: 'Covers loss of cash, cheques and other negotiable instruments from insured perils on the premises or in transit.' },
      { title: 'Goods in Transit', body: 'Covers accidental loss or damage of property while in transit by rail, road or air.' },
      { title: 'Glass', body: 'Covers accidental breakage of internal and external glass, lettering or ornamental glass.' },
      { title: 'Fidelity', body: 'Covers loss of money or direct financial loss caused by the dishonesty of employees, including contract staff.' },
      { title: 'Accounts Receivable', body: 'Covers loss or damage to customer account records that leaves outstanding balances untraceable.' },
      { title: 'Burglary', body: 'Covers theft of contents after forcible or violent entry or exit, and damage resulting from the theft or attempted theft.' },
    ],
  },
  {
    slug: 'health',
    name: 'Health',
    tagline: 'Medical aid and health cover administered through CredSure Health.',
    summary:
      'CredSure Health (Pvt) Ltd is a division of CredSure Insurance and a registered administrator of medical aid and health insurance, regulated by IPEC and the Ministry of Health & Child Welfare.',
    coverages: [
      { title: 'Micro health packages', body: 'Consultations, acute and chronic medication, dental, hospitalisation, lab, radiology, maternity, oncology, optical and a funeral grant.' },
      { title: 'Classic packages', body: 'The same service range with access to a wider set of approved facilities.' },
      { title: 'Approved facilities', body: 'Access to government, local authority, mission and private facilities depending on the package.' },
      { title: 'Membership', body: 'Individual and group options - ask an agent about eligibility and waiting periods.' },
    ],
  },
]

export function findInsuranceProduct(slug: string | undefined): InsuranceProduct | undefined {
  return insuranceProducts.find((product) => product.slug === slug)
}

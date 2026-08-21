# MPLADS training data provenance

Nirikshan trains from the `india-mplads-works` work-level dataset maintained by
Vonter and generated from the Government of India MPLADS public portal.

- Original government portal: <https://mplads.gov.in/>
- Reproducible dataset repository: <https://github.com/Vonter/india-mplads-works>
- Pinned source commit: `607d6f3eb99ceadba12619f3bbb9ff6e06d52ae5`
- Raw file SHA-256: `aa1d0b7c9c6bbe014a1af772a22ab3dc0a6eb24d043695060abaa0f94333e413`
- Dataset snapshot range: 26 April 2023 through 4 March 2024
- Raw records: 60,359
- Valid training records after documented cleaning: 56,129
- License: Open Database License (ODbL) 1.0

The source repository includes the HTML fetcher and CSV flattening script used
to derive the dataset from the MPLADS portal. Public use of the dataset or an
adapted database must preserve the attribution and share-alike terms in ODbL
1.0: <https://opendatacommons.org/licenses/odbl/1-0/>.

## Model scope and limitations

The public records do not contain adjudicated fraud labels, verified physical
progress percentages, final expenditure for every work, or ground-truth delay
outcomes. Nirikshan therefore does not train or claim a fraud classifier.

It trains:

1. A peer-allocation regression model that identifies unusual recommended
   allocations relative to description, state, category, and house.
2. A delivery-risk proxy model whose positive label means a work was not
   completed and was at least 180 days old at the source snapshot.
3. A TF-IDF nearest-neighbour index for similar descriptions within the same
   constituency, weighted by village, city, or block proximity.

The composite score is a transparent review-prioritisation rule. It is not
evidence of fraud, wrongdoing, or administrative fault. Officers must validate
current source records and field evidence before taking action.

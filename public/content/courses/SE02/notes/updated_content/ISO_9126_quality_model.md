# ISO/IEC 9126 is Withdrawn — Use the 25010/25019 Quality Models

CS611 introduces quality through “ISO-9126,” the six-characteristic software product quality model. That is now a withdrawn reference point, not a current standard to apply uncritically. ISO/IEC 9126-1:2001 has been withdrawn and replaced by the ISO/IEC 25000 series; the IEC catalogue record for ISO/IEC 25010:2011 marks that edition as replaced by ISO/IEC 25010:2023 ([IEC record](https://webstore.iec.ch/en/publication/11245)). The successor line is also not frozen: the 2011 catalogue record lists ISO/IEC 25002:2024, ISO/IEC 25010:2023 and ISO/IEC 25019:2023 as new versions ([ISO/IEC 25010:2011 record at IEC](https://webstore.iec.ch/en/publication/11245)). This is a genuine standards supersession; the age of the handout is not the issue.

The modern replacement is the SQuaRE family. ISO/IEC 25010:2023 defines a product quality model with nine characteristics, further divided into sub-characteristics, applicable to ICT and software products and usable for requirements specification, testing objectives and acceptance criteria ([ISO/IEC 25010:2023, IEC Webstore](https://webstore.iec.ch/en/publication/90024)). Quality-in-use is treated separately: ISO/IEC 25019:2023 defines three characteristics for products or systems used in a specified context of use ([ISO/IEC 25019:2023, IEC Webstore](https://webstore.iec.ch/en/publication/90105)). A current product-quality model uses these headings: functional suitability, performance efficiency, compatibility, interaction capability, reliability, security, maintainability, flexibility and safety; compare this with the old six-heading ISO 9126 list ([current characteristic definitions](https://iso25000.com/index.php/en/iso-25000-standards/iso-25010)).

Minimal before/after:

```text
Before (CS611 framing):
  Quality = functionality + reliability + usability +
            efficiency + maintainability + portability
  -> Six headings from withdrawn ISO/IEC 9126.

After (SQuaRE framing):
  Requirement: The result portal shall meet stated quality in use
               and product-quality objectives in its context of use.
  Example: Performance efficiency / time behaviour:
           p95 server response <= 2 s at 200 concurrent requests.
  Example: Reliability / availability:
           >= 99.5% successful health probes per calendar month.
```

Do not mechanically rename the six headings: map each requirement to a current characteristic, then define its context, measure, threshold and evaluation method. ISO 9126’s “portability” does not simply become one modern label; aspects of adaptability, installability and replaceability sit under flexibility, while interaction/usability concerns are remodelled under interaction capability. In particular, do not repeat an old claim that the 2011 eight-characteristic edition is the latest; the 2023 product model is the current edition.

The evaluation invariant is that every retained quality requirement must have a stakeholder-relevant purpose and evidence. A “maintainability” goal may be operationalised through modularity/testability measures and a change exercise; a “security” goal must distinguish confidentiality, integrity, accountability and other relevant sub-characteristics rather than serving as a generic non-functional bucket. Supersedure does not invalidate the older model’s teaching value: ISO 9126 remains useful historical vocabulary, but citing a withdrawn standard as the current compliance target creates a specification and procurement problem.

**VU exam vs. modern practice:** For an exam tied to the CS611 handout, know the historical ISO-9126 six characteristics and the SQuaRE/25010 mapping; in real quality work, cite ISO/IEC 25010:2023 and ISO/IEC 25019:2023 and use measurable quality requirements.

## Sources
- [IEC — ISO/IEC 25010:2011 (replaced by 2023 edition)](https://webstore.iec.ch/en/publication/11245)
- [ISO/IEC 25010:2011 at IEC Webstore — replaced by ISO/IEC 25010:2023](https://webstore.iec.ch/en/publication/11245)
- [ISO/IEC 25010:2023 — Product quality model](https://webstore.iec.ch/en/publication/90024)
- [ISO/IEC 25019:2023 — Quality-in-use model](https://webstore.iec.ch/en/publication/90105)
- [ISO/IEC 25010 characteristic and sub-characteristic definitions](https://iso25000.com/index.php/en/iso-25000-standards/iso-25010)
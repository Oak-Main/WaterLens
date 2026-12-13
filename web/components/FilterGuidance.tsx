import { Prose } from "@/components/institutional/Prose";

export function FilterGuidance({ lead = false }: { lead?: boolean }) {
  return (
    <Prose>
      <p><strong>Certification pending verification.</strong> We are withholding product recommendations while we check the exact model, cartridge and contaminant in each listing.</p>
      {lead ? (
        <>
          <p><strong>Look up the exact filter model and replacement cartridge in the certifier’s directory.</strong> The listing must specifically say the combination reduces lead. A lead-free materials mark covers the product’s materials. A standard number on its own cannot establish what the filter removes.</p>
        <p>For pitchers and point-of-use filters, <a href="https://www.epa.gov/water-research/consumer-tool-identifying-point-use-and-pitcher-filters-certified-reduce-lead">EPA’s selection guide</a> looks for certified lead reduction to 5 ppb or less under NSF/ANSI 53 and Class I particulate reduction under NSF/ANSI 42. For <a href="https://www.nsf.org/gb/en/knowledge-library/nsf-ansi-58-reverse-osmosis-drinking-water-treatment-systems">reverse osmosis systems under NSF/ANSI 58</a>, lead reduction is an optional claim. Check that it appears in the listing.</p>
        </>
      ) : (
        <p>Match the model and replacement cartridge with the specific reduction claim in the certifier’s directory. Check the rated capacity and operating conditions. A standard number or a materials mark alone cannot tell you what the filter removes.</p>
      )}
      <p><a href="https://info.nsf.org/Certified/DWTU/">Search NSF’s drinking water treatment listings</a> or check the directory of the certifier named on your product.</p>
    </Prose>
  );
}

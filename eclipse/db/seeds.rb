# frozen_string_literal: true

# Idempotent demo catalog (fictional models). Replace with real datasheet data when ready.

PANELS = [
  { sku: "HF-440M-01", manufacturer: "HelioForge", name: "HF-440M Mono", width_mm: 1134, height_mm: 1722,
    power_watts: 440, price_cents: 189_00, efficiency_percent: 20.8 },
  { sku: "HF-550P-02", manufacturer: "HelioForge", name: "HF-550P Bifacial", width_mm: 1134, height_mm: 2278,
    power_watts: 550, price_cents: 249_00, efficiency_percent: 21.2 },
  { sku: "LE-480T-01", manufacturer: "LumenEdge", name: "LE-480 TOPCon", width_mm: 1098, height_mm: 2094,
    power_watts: 480, price_cents: 215_00, efficiency_percent: 21.5 },
  { sku: "LE-600B-02", manufacturer: "LumenEdge", name: "LE-600 Blackframe", width_mm: 1134, height_mm: 2387,
    power_watts: 600, price_cents: 289_00, efficiency_percent: 21.8 },
  { sku: "AZ-415C-01", manufacturer: "AuroraZenith", name: "AZ-415 Compact", width_mm: 1038, height_mm: 1650,
    power_watts: 415, price_cents: 175_00, efficiency_percent: 20.4 },
  { sku: "AZ-540S-02", manufacturer: "AuroraZenith", name: "AZ-540 Shingle", width_mm: 1134, height_mm: 2187,
    power_watts: 540, price_cents: 265_00, efficiency_percent: 21.4 },
  { sku: "SK-455H-01", manufacturer: "SolKite", name: "SK-455 Half-cut", width_mm: 1114, height_mm: 1760,
    power_watts: 455, price_cents: 192_00, efficiency_percent: 20.9 },
  { sku: "SK-590M-02", manufacturer: "SolKite", name: "SK-590 Max", width_mm: 1156, height_mm: 2298,
    power_watts: 590, price_cents: 299_00, efficiency_percent: 22.1 },
  { sku: "NV-430F-01", manufacturer: "NovaVolta", name: "NV-430 Flex-fit", width_mm: 1080, height_mm: 1680,
    power_watts: 430, price_cents: 182_00, efficiency_percent: 20.6 },
  { sku: "NV-565D-02", manufacturer: "NovaVolta", name: "NV-565 Duo", width_mm: 1134, height_mm: 2256,
    power_watts: 565, price_cents: 278_00, efficiency_percent: 21.6 },
  { sku: "CR-405S-01", manufacturer: "CirrusRay", name: "CR-405 Slim", width_mm: 1015, height_mm: 1692,
    power_watts: 405, price_cents: 168_00, efficiency_percent: 20.2 },
  { sku: "CR-620X-02", manufacturer: "CirrusRay", name: "CR-620 X-Series", width_mm: 1187, height_mm: 2394,
    power_watts: 620, price_cents: 319_00, efficiency_percent: 22.3 }
].freeze

PANELS.each do |attrs|
  record = SolarPanel.find_or_initialize_by(sku: attrs[:sku])
  record.assign_attributes(attrs)
  record.save!
end

Rails.logger.info { "Seeded #{SolarPanel.count} solar panels" }

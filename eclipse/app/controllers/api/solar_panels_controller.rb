# frozen_string_literal: true

module Api
  class SolarPanelsController < ApplicationController
    # GET /api/solar_panels
    # JSON: { "solar_panels": [ { id, name, manufacturer, sku, width_mm, height_mm,
    #                            power_watts, price_cents, efficiency_percent } ] }
    def index
      panels = SolarPanel.order(:manufacturer, :name)
      render json: {
        solar_panels: panels.map { |p| panel_json(p) }
      }
    end

    private

    def panel_json(panel)
      {
        id: panel.id,
        name: panel.name,
        manufacturer: panel.manufacturer,
        sku: panel.sku,
        width_mm: panel.width_mm,
        height_mm: panel.height_mm,
        power_watts: panel.power_watts,
        price_cents: panel.price_cents,
        efficiency_percent: panel.efficiency_percent&.to_f
      }
    end
  end
end

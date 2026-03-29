# frozen_string_literal: true

class SolarPanel < ApplicationRecord
  validates :name, :manufacturer, :sku, presence: true
  validates :sku, uniqueness: true
  validates :width_mm, :height_mm, :power_watts, :price_cents,
            numericality: { only_integer: true, greater_than: 0 }
  validates :efficiency_percent,
            numericality: { greater_than: 0, less_than_or_equal_to: 100 },
            allow_nil: true
end

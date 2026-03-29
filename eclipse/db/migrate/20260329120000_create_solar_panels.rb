# frozen_string_literal: true

class CreateSolarPanels < ActiveRecord::Migration[8.1]
  def change
    create_table :solar_panels do |t|
      t.string :name, null: false
      t.string :manufacturer, null: false
      t.string :sku, null: false
      t.integer :width_mm, null: false
      t.integer :height_mm, null: false
      t.integer :power_watts, null: false
      t.integer :price_cents, null: false
      t.decimal :efficiency_percent, precision: 5, scale: 2

      t.timestamps
    end

    add_index :solar_panels, :sku, unique: true
  end
end

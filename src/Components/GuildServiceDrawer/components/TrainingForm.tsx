"use client";
import { useState } from "react";
import { Button } from "@/Components/GuildUI";
import ServicePrice from "@/Components/GuildUI/ServicePrice";
import { ATTRIBUTE_LABELS } from "@/Data/guildPrototype";
import {
  trainingAttributes,
  trainingPreview,
  trainingPrograms,
} from "@/Data/education";
import { useGuildPrototypeStore } from "@/Stores/useGuildPrototypeStore";
import type { Adventurer, Attribute, Institution } from "@/Types/guild";

export default function TrainingForm({
  member,
  institution,
  full,
  onClose,
}: {
  member: Adventurer;
  institution: Institution;
  full: boolean;
  onClose: () => void;
}) {
  const state = useGuildPrototypeStore();
  const initial: Attribute = {
    Warrior: "strength",
    Archer: "perception",
    Mage: "intelligence",
    Priest: "willpower",
  }[member.job] as Attribute;
  const [attributes, setAttributes] = useState<Attribute[]>([initial]);
  const [single, setSingle] = useState<"short" | "intensive">("short");
  const selection = {
    program: attributes.length > 1 ? ("combined" as const) : single,
    attributes,
  };
  const preview = trainingPreview(member, selection, institution, state.day);
  return (
    <div className="member-training-form">
      <fieldset>
        <legend>
          Kemampuan yang dilatih <small>· maksimal 3</small>
        </legend>
        <div className="member-training-choices">
          {trainingAttributes.map((attribute) => (
            <label key={attribute}>
              <input
                type="checkbox"
                checked={attributes.includes(attribute)}
                disabled={
                  member.attributes[attribute] >= 100 ||
                  (attributes.length >= 3 && !attributes.includes(attribute))
                }
                onChange={(event) =>
                  setAttributes((current) =>
                    event.target.checked
                      ? [...current, attribute]
                      : current.filter((a) => a !== attribute),
                  )
                }
              />
              <span>{ATTRIBUTE_LABELS[attribute]}</span>
              <strong>{member.attributes[attribute]}</strong>
            </label>
          ))}
        </div>
      </fieldset>
      {attributes.length <= 1 ? (
        <label className="member-shop-label">
          Program
          <select
            className="g-select"
            value={single}
            onChange={(event) =>
              setSingle(event.target.value as "short" | "intensive")
            }
          >
            <option value="short">{trainingPrograms.short.label}</option>
            <option value="intensive">
              {trainingPrograms.intensive.label}
            </option>
          </select>
        </label>
      ) : (
        <p>Latihan gabungan · {attributes.length} kemampuan</p>
      )}
      {preview ? (
        <section className="member-training-preview" aria-live="polite">
          <h3>Hasil pendidikan</h3>
          {attributes.map((attribute) => (
            <div key={attribute}>
              <span>{ATTRIBUTE_LABELS[attribute]}</span>
              <strong>
                {member.attributes[attribute]} →{" "}
                {member.attributes[attribute] + (preview.gains[attribute] ?? 0)}{" "}
                <small>(+{preview.gains[attribute]})</small>
              </strong>
            </div>
          ))}
          <div>
            <span>Durasi</span>
            <strong>
              {preview.baseDays !== preview.endDay - state.day ? (
                <>
                  <del>{preview.baseDays} hari</del> →{" "}
                </>
              ) : null}
              {preview.endDay - state.day} hari · kembali hari {preview.endDay}
            </strong>
          </div>
          <div>
            <span>Progres sertifikasi</span>
            <strong>+{preview.rankXp}</strong>
          </div>
          <div>
            <span>Biaya dari kas guild</span>
            <ServicePrice
              base={preview.baseCost ?? preview.cost}
              amount={preview.cost}
            />
          </div>
        </section>
      ) : (
        <p role="status">Pilih 1–3 kemampuan yang belum mencapai 100.</p>
      )}
      <p className="g-section-note">
        Anggota tidak tersedia untuk penugasan selama pendidikan.
      </p>
      <div className="g-drawer-actions">
        <Button variant="secondary" onClick={onClose}>
          Tutup
        </Button>
        <Button
          disabled={state.busy || full || !preview || state.gold < preview.cost}
          onClick={async () => {
            if (await state.schedule(member.id, institution.id, selection))
              onClose();
          }}
        >
          Daftarkan pendidikan
        </Button>
      </div>
      {preview && state.gold < preview.cost ? (
        <p role="status">Dana guild belum mencukupi.</p>
      ) : null}
    </div>
  );
}

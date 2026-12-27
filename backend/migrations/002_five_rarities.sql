-- Two harder levels. Answers already saved keep the level they have.
alter table answers drop constraint answers_rarity_check;
alter table answers add constraint answers_rarity_check
  check (rarity in ('common', 'uncommon', 'rare', 'epic', 'legendary'));

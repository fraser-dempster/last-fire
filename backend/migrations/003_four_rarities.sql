-- Back to one level fewer. Epic answers were worth 8 seconds, which is what rare ones are worth now.
update answers set rarity = 'rare' where rarity = 'epic';
alter table answers drop constraint answers_rarity_check;
alter table answers add constraint answers_rarity_check
  check (rarity in ('common', 'uncommon', 'rare', 'legendary'));

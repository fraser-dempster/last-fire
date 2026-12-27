-- Giving a prompt a day is what lets players see it, so drafts lose theirs until someone schedules them.
alter table prompts alter column play_on drop not null;
update prompts set play_on = null where status = 'draft';
alter table prompts drop column status;

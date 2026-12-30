-- How each key is really written, so a near miss can be answered with "Did you mean hair brush?".
-- Other names saved before this stay empty, as their spelling is lost. They still count, but aren't suggested.
alter table answer_keys add column spelling text;
update answer_keys k set spelling = a.name from answers a
  where a.id = k.answer_id
    -- Keys drop spaces, punctuation and a plural "s".
    and k.key in (
      regexp_replace(lower(a.name), '[^a-z0-9]', '', 'g'),
      regexp_replace(regexp_replace(lower(a.name), '[^a-z0-9]', '', 'g'), 's$', '')
    );

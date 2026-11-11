-- Dubai (DXB) was created inactive; switch it on so its centres and users can sign in and be picked in the admin forms.
update public.districts set is_active = true, updated_at = now() where code = 'DXB' and not is_active;

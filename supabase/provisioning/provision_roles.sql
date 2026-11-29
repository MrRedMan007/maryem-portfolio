-- ============================================================================
-- Maryem Portfolio — Script de provisioning des rôles (à exécuter manuellement)
-- ============================================================================
-- PRÉREQUIS :
-- 1. Dans Supabase Dashboard > Authentication > Providers > Email :
--    désactivez "Allow new users to sign up".
-- 2. Dans Supabase Dashboard > Authentication > Users > Add user :
--    créez les deux comptes (Maryem et Enseignant) avec leurs vraies adresses
--    email et des mots de passe forts (cochez "Auto Confirm User").
-- 3. Remplacez les deux placeholders ci-dessous par les vraies adresses email
--    créées à l'étape 2, puis exécutez ce script dans le SQL Editor Supabase.
-- ============================================================================

DO $$
DECLARE
  v_maryem_email  CONSTANT text := '<EMAIL_REEL_DE_MARYEM>';
  v_teacher_email CONSTANT text := '<EMAIL_REEL_DE_L_ENSEIGNANT>';
  v_maryem_id  uuid;
  v_teacher_id uuid;
BEGIN
  IF v_maryem_email LIKE '<%' OR v_teacher_email LIKE '<%' THEN
    RAISE EXCEPTION 'Veuillez remplacer les placeholders email par les vraies adresses créées dans Authentication > Users.';
  END IF;

  SELECT id INTO v_maryem_id FROM auth.users WHERE lower(email) = lower(v_maryem_email);
  IF v_maryem_id IS NULL THEN
    RAISE EXCEPTION 'Aucun utilisateur trouvé pour Maryem (%). Créez d''abord le compte dans Authentication > Users.', v_maryem_email;
  END IF;

  SELECT id INTO v_teacher_id FROM auth.users WHERE lower(email) = lower(v_teacher_email);
  IF v_teacher_id IS NULL THEN
    RAISE EXCEPTION 'Aucun utilisateur trouvé pour l''enseignant (%). Créez d''abord le compte dans Authentication > Users.', v_teacher_email;
  END IF;

  IF v_maryem_id = v_teacher_id THEN
    RAISE EXCEPTION 'Maryem et l''enseignant doivent avoir deux comptes distincts.';
  END IF;

  -- Attribution du rôle administrateur à Maryem
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_maryem_id, 'admin'::public.app_role)
  ON CONFLICT (user_id) DO UPDATE SET role = 'admin'::public.app_role;

  -- Attribution du rôle lecture seule à l'enseignant
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_teacher_id, 'teacher'::public.app_role)
  ON CONFLICT (user_id) DO UPDATE SET role = 'teacher'::public.app_role;

  -- Initialisation du profil académique vide de Maryem (aucune donnée inventée)
  INSERT INTO public.profiles (user_id, specialty)
  VALUES (v_maryem_id, 'Management et Comptabilité')
  ON CONFLICT (user_id) DO NOTHING;

  RAISE NOTICE 'Provisioning terminé avec succès : Maryem (%) = admin, Enseignant (%) = teacher.', v_maryem_id, v_teacher_id;
END
$$;

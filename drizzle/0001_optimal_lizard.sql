ALTER TABLE "user" ADD CONSTRAINT "user_type_role_scope_chk" CHECK ((
        ("user"."user_type" = 'platformAdmin' AND "user"."role" IN ('super_admin')) OR
        ("user"."user_type" = 'businessOwner' AND "user"."role" IN ('owner')) OR
        ("user"."user_type" = 'appUser' AND "user"."role" IN ('customer'))
      ));
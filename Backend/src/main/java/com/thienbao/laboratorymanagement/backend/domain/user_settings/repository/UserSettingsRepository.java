package com.thienbao.laboratorymanagement.backend.domain.user_settings.repository;

import com.thienbao.laboratorymanagement.backend.domain.user_settings.entity.UserSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserSettingsRepository extends JpaRepository<UserSettings, Long> {
}

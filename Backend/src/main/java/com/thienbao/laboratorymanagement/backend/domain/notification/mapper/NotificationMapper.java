package com.thienbao.laboratorymanagement.backend.domain.notification.mapper;

import com.thienbao.laboratorymanagement.backend.config.MapStructConfig;
import com.thienbao.laboratorymanagement.backend.domain.notification.dto.NotificationResponseDto;
import com.thienbao.laboratorymanagement.backend.domain.notification.entity.Notification;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(config = MapStructConfig.class)
public interface NotificationMapper {

	@Mapping(target = "userId", source = "user.id")
	NotificationResponseDto toDto(Notification notification);

	List<NotificationResponseDto> toDtoList(List<Notification> notifications);

}
